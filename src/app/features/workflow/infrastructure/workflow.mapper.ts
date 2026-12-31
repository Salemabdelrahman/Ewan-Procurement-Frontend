import { WorkflowActionKind, WorkflowHistoryEntry } from '@shared/business/workflow/workflow.model';
import {
  WorkflowStepProgress,
  WorkflowStepState,
  WorkflowStepTask,
} from '@shared/business/workflow/workflow-progress.model';
import { ProgressDto, ProgressEntryDto, ProgressStepDto, TaskDto } from './workflow.dto';
import { PendingRequest } from '../domain/pending-request.model';

const TASK_APPROVED = 3;
const TASK_REJECTED = 4;
const TASK_RETURNED = 5;
const TASK_CANCELLED = 6;
const INSTANCE_RUNNING = 1;

const ACTION_KINDS: Readonly<Record<number, WorkflowActionKind>> = {
  1: 'approve',
  2: 'reject',
  3: 'return',
  4: 'cancel',
  5: 'delegate',
};

export function asUtc(value: string): string {
  return /(z|[+-]\d{2}:?\d{2})$/i.test(value) ? value : `${value}Z`;
}

export function toPendingRequest(dto: TaskDto): PendingRequest {
  return {
    id: dto.taskId,
    documentId: dto.documentId,
    documentType: dto.documentType,
    documentVersion: dto.documentVersion,
    number: dto.documentNumber ?? dto.documentId.slice(0, 8),
    requesterName: dto.requesterName,
    amount: dto.amount,
    stepName: dto.stepName,
    createdAt: asUtc(dto.startedAtUtc),
    dueAt: asUtc(dto.dueAtUtc),
    onBehalfOfName: dto.delegatedForName,
    canReassign: dto.canReassign,
  };
}

export function toSteps(dto: ProgressDto, language: string): readonly WorkflowStepProgress[] {
  return dto.steps.map((step) => toStep(step, dto, language === 'en'));
}

export function toHistory(dto: ProgressDto, language: string): readonly WorkflowHistoryEntry[] {
  return dto.history.map((entry) => toEntry(entry, language === 'en'));
}

function toStep(step: ProgressStepDto, dto: ProgressDto, english: boolean): WorkflowStepProgress {
  const comments = new Map(
    dto.history
      .filter((entry) => entry.taskId && entry.action !== 5 && entry.comment)
      .map((entry) => [entry.taskId, entry.comment ?? undefined]),
  );
  const tasks = step.tasks
    .filter((task) => task.status !== TASK_CANCELLED)
    .map((task): WorkflowStepTask => ({
      id: task.id,
      assignee: task.assigneeName,
      state:
        task.status === TASK_APPROVED
          ? 'completed'
          : task.status === TASK_REJECTED || task.status === TASK_RETURNED
            ? 'rejected'
            : 'pending',
      actedAt: task.actedAtUtc ? asUtc(task.actedAtUtc) : undefined,
      comment: comments.get(task.id),
    }));
  const state = stepState(step, dto.status);
  const acted = tasks.filter((task) => task.actedAt);
  const last = acted.sort((a, b) => (a.actedAt ?? '').localeCompare(b.actedAt ?? '')).at(-1);
  const returned = step.tasks.some((task) => task.status === TASK_RETURNED);
  return {
    id: String(step.order),
    name: step.name,
    state,
    statusLabel: returned ? (english ? 'Returned' : 'أُعيد للتعديل') : undefined,
    actor: tasks.length === 1 ? tasks[0].assignee : last?.assignee,
    actedAt: last?.actedAt,
    comment: tasks.length === 1 ? tasks[0].comment : undefined,
    parallel: tasks.length > 1,
    tasks: tasks.length > 1 ? tasks : [],
  };
}

function stepState(step: ProgressStepDto, instanceStatus: number): WorkflowStepState {
  if (step.tasks.some((task) => task.status === TASK_REJECTED || task.status === TASK_RETURNED)) {
    return 'rejected';
  }
  const approved = step.tasks.filter((task) => task.status === TASK_APPROVED).length;
  if (approved >= step.requiredApprovals) {
    return 'approved';
  }
  return instanceStatus === INSTANCE_RUNNING ? 'pending' : 'skipped';
}

function toEntry(entry: ProgressEntryDto, english: boolean): WorkflowHistoryEntry {
  const kind = entry.action === null ? 'submit' : ACTION_KINDS[entry.action];
  const reassigned = kind === 'delegate';
  return {
    id: entry.id,
    kind,
    actionLabel: reassigned
      ? english
        ? `Reassigned to ${entry.targetName}`
        : `أُعيد الإسناد إلى ${entry.targetName}`
      : undefined,
    stage: entry.stepName ?? (english ? 'Request' : 'الطلب'),
    actor: entry.actorName,
    onBehalfOf: reassigned ? undefined : (entry.onBehalfOfName ?? undefined),
    comment: entry.comment ?? undefined,
    occurredAt: asUtc(entry.occurredAtUtc),
  };
}
