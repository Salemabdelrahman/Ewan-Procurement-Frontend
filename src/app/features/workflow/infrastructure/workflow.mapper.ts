import {
  localName,
  WorkflowAction,
  WorkflowActionKind,
  WorkflowHistoryEntry,
  WorkflowStage,
} from '@shared/business/workflow/workflow.model';
import {
  HistoryEntryDto,
  MyTasksResponseDto,
  TaskDecisionDto,
  WorkflowTaskDto,
} from './workflow.dto';

export const TASK_DECISIONS: readonly TaskDecisionDto[] = ['approve', 'return', 'reject'];

const DECISION_NAMES: Readonly<Record<TaskDecisionDto, { nameAr: string; nameEn: string }>> = {
  approve: { nameAr: 'اعتماد', nameEn: 'Approve' },
  return: { nameAr: 'إرجاع للتصحيح', nameEn: 'Return for correction' },
  reject: { nameAr: 'رفض', nameEn: 'Reject' },
};

const KNOWN_KINDS = new Set<string>([
  'submit',
  'approve',
  'reject',
  'return',
  'resubmit',
  'cancel',
  'delegate',
  'escalate',
]);

export function isTaskDecision(value: string): value is TaskDecisionDto {
  return (TASK_DECISIONS as readonly string[]).includes(value);
}

export function toTasks(response: MyTasksResponseDto): readonly WorkflowTaskDto[] {
  return Array.isArray(response) ? response : (response as { items: WorkflowTaskDto[] }).items;
}

/** The task of the current user becomes the "current stage" of its document. */
export function toStage(task: WorkflowTaskDto): WorkflowStage {
  const stageId = task.stepId ?? task.id;
  const allowed = task.allowedDecisions?.length ? task.allowedDecisions : TASK_DECISIONS;
  return {
    id: stageId,
    definitionId: task.definitionId ?? task.instanceId,
    nameAr: task.stepNameAr ?? '',
    nameEn: task.stepNameEn ?? '',
    statusId: null,
    workflowStatusId: null,
    actions: TASK_DECISIONS.filter((decision) => allowed.includes(decision)).map(
      (decision): WorkflowAction => ({
        id: decision,
        stageId,
        kind: decision,
        ...DECISION_NAMES[decision],
        // Without information from the API: a reason for reject and return, as the roadmap asks.
        commentRequired: task.commentRequiredFor
          ? task.commentRequiredFor.includes(decision)
          : decision !== 'approve',
      }),
    ),
  };
}

/** A document without a task for this user: nothing to decide. */
export function emptyStage(entityId: string): WorkflowStage {
  return {
    id: entityId,
    definitionId: entityId,
    nameAr: '',
    nameEn: '',
    statusId: null,
    workflowStatusId: null,
    actions: [],
  };
}

export function toHistoryEntry(dto: HistoryEntryDto, language: string): WorkflowHistoryEntry {
  const text = (nameAr?: string | null, nameEn?: string | null) =>
    localName({ nameAr: nameAr ?? '', nameEn: nameEn ?? '' }, language);
  return {
    id: dto.id,
    kind: KNOWN_KINDS.has(dto.action) ? (dto.action as WorkflowActionKind) : undefined,
    actionLabel: text(dto.actionNameAr, dto.actionNameEn) || undefined,
    stage: text(dto.stepNameAr, dto.stepNameEn),
    actor: dto.actorName,
    onBehalfOf: dto.onBehalfOfName ?? undefined,
    comment: dto.comment ?? undefined,
    occurredAt: dto.occurredAtUtc,
  };
}
