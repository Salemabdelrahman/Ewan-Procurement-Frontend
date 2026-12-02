import { Injectable } from '@angular/core';
import { WorkflowGateway } from '@shared/business/workflow/workflow-gateway';
import {
  WorkflowAction,
  WorkflowDecisionCommand,
  WorkflowDecisionOutcome,
  WorkflowDefinition,
  WorkflowHistoryEntry,
  WorkflowStage,
} from '@shared/business/workflow/workflow.model';
import { WorkflowStepProgress } from '@shared/business/workflow/workflow-progress.model';
import { delay, Observable, of, throwError } from 'rxjs';

const DEFINITION_ID = 'requisition-flow';

const action = (
  id: string,
  stageId: string,
  nameAr: string,
  nameEn: string,
  extra: Partial<WorkflowAction> = {},
): WorkflowAction => ({ id, stageId, nameAr, nameEn, commentRequired: true, ...extra });

const stage = (
  id: string,
  nameAr: string,
  nameEn: string,
  statusId: string | null,
  actions: WorkflowAction[] = [],
): WorkflowStage => ({
  id,
  nameAr,
  nameEn,
  definitionId: DEFINITION_ID,
  statusId,
  workflowStatusId: statusId && `wf-${statusId}`,
  actions,
});

const STAGES: readonly WorkflowStage[] = [
  stage('all', 'الكل', 'All', null),
  stage('manager', 'اعتماد المدير المباشر', 'Manager approval', 'PendingManager', [
    action('approve', 'manager', 'اعتماد', 'Approve', {
      kind: 'approve',
      permission: 'requisitions.approve',
      commentRequired: false,
    }),
    action('return', 'manager', 'إرجاع للتصحيح', 'Return', {
      kind: 'return',
      permission: 'requisitions.approve',
    }),
    action('reject', 'manager', 'رفض', 'Reject', {
      kind: 'reject',
      permission: 'requisitions.approve',
    }),
  ]),
  stage('budget', 'مراجعة الميزانية', 'Budget review', 'PendingBudget', [
    action('approve', 'budget', 'اعتماد', 'Approve', {
      kind: 'approve',
      permission: 'budget.review',
      commentRequired: false,
    }),
    action('return', 'budget', 'إرجاع للتصحيح', 'Return', {
      kind: 'return',
      permission: 'budget.review',
    }),
  ]),
  stage('done', 'معتمد', 'Approved', 'Approved'),
];

/**
 * Development only. Same contract as the Workflow API: the only decisions are approve, reject
 * and return (`POST /workflow/tasks/{id}/<decision>`); other action ids are refused.
 * TODO: the API has no endpoint for the stages yet, so `definition` is served from memory here
 * while the production gateway reports it as unavailable. Decisions are kept in memory so the history shows them.
 * A document whose code ends with "7" is refused, to show the "not changed" result.
 */
@Injectable()
export class MockWorkflowGateway extends WorkflowGateway {
  private readonly history$ = new Map<string, WorkflowHistoryEntry[]>();

  override definition(key: string): Observable<WorkflowDefinition> {
    if (key === 'unknown') {
      return throwError(() => new Error('Unknown workflow')).pipe(delay(300));
    }
    return this.reply({
      key,
      layout: 'flat',
      statusField: 'StatusId',
      groups: [{ id: key, nameAr: '', nameEn: '', stages: STAGES }],
    });
  }

  override currentStage(): Observable<WorkflowStage> {
    return this.reply(STAGES[1]);
  }

  override history(entityId: string): Observable<readonly WorkflowHistoryEntry[]> {
    const step = (
      index: number,
      entry: Omit<WorkflowHistoryEntry, 'id'>,
    ): WorkflowHistoryEntry => ({ id: `${entityId}-${index}`, ...entry });
    return this.reply([
      step(1, {
        kind: 'submit',
        stage: 'إنشاء الطلب',
        actionLabel: 'تم الإنشاء',
        actor: 'أحمد علي',
        occurredAt: '2026-11-20T08:30:00Z',
      }),
      step(2, {
        kind: 'submit',
        stage: 'إرسال الطلب',
        actionLabel: 'تم الإرسال',
        actor: 'أحمد علي',
        occurredAt: '2026-11-20T08:34:00Z',
      }),
      step(3, {
        kind: 'cancel',
        stage: 'مراجعة المستودع',
        actionLabel: 'تم التخطي',
        actor: 'النظام',
        occurredAt: '2026-11-20T08:34:00Z',
      }),
      step(4, {
        kind: 'approve',
        stage: 'اعتماد المدير المباشر',
        actionLabel: 'تمت الموافقة',
        actor: 'سارة محمد',
        onBehalfOf: 'خالد عمر',
        comment: 'تمت مراجعة المواصفات الفنية.',
        occurredAt: '2026-11-21T10:05:00Z',
      }),
      ...(this.history$.get(entityId) ?? []),
    ]);
  }

  override decide(
    command: WorkflowDecisionCommand,
  ): Observable<readonly WorkflowDecisionOutcome[]> {
    if (!['approve', 'reject', 'return'].includes(command.actionId)) {
      return throwError(() => new Error(`Unknown decision ${command.actionId}`)).pipe(delay(300));
    }
    const found = STAGES.find((item) => item.id === command.stageId)?.actions.find(
      (item) => item.id === command.actionId,
    );
    const outcomes = command.entities.map((entity) => {
      const changed = !entity.code.endsWith('7');
      if (changed) {
        const entries = this.history$.get(entity.id) ?? [];
        entries.push({
          id: `${entity.id}-${entries.length + 1}`,
          kind: found?.kind,
          actionLabel: found?.nameAr,
          stage: STAGES.find((item) => item.id === command.stageId)?.nameAr ?? '',
          actor: 'مستخدم تجريبي',
          comment: command.comment || undefined,
          occurredAt: new Date().toISOString(),
        });
        this.history$.set(entity.id, entries);
      }
      return { entityId: entity.id, code: entity.code, changed };
    });
    return this.reply(outcomes);
  }

  override progress(entityId: string): Observable<readonly WorkflowStepProgress[]> {
    const decided = (this.history$.get(entityId) ?? []).at(-1);
    return this.reply([
      {
        id: 's1',
        name: 'إنشاء الطلب',
        state: 'approved',
        statusLabel: 'تم الإنشاء',
        actor: 'أحمد علي',
        actedAt: '2026-11-20T08:30:00Z',
        parallel: false,
        tasks: [],
      },
      {
        id: 's2',
        name: 'إرسال الطلب',
        state: 'approved',
        statusLabel: 'تم الإرسال',
        actor: 'أحمد علي',
        actedAt: '2026-11-20T08:34:00Z',
        parallel: false,
        tasks: [],
      },
      {
        id: 's3',
        name: 'مراجعة المستودع',
        state: 'skipped',
        statusLabel: 'تم التخطي',
        parallel: false,
        tasks: [],
      },
      {
        id: 's4',
        name: 'اعتماد المدير المباشر',
        state: decided ? (decided.kind === 'reject' ? 'rejected' : 'approved') : 'approved',
        statusLabel: decided?.actionLabel ?? 'تمت الموافقة',
        actor: decided?.actor ?? 'سارة محمد',
        actedAt: decided?.occurredAt ?? '2026-11-21T10:05:00Z',
        comment: decided?.comment ?? 'تمت مراجعة المواصفات الفنية.',
        parallel: false,
        tasks: [],
      },
      {
        id: 's5',
        name: 'اعتماد لجنة المشتريات',
        state: 'pending',
        parallel: true,
        tasks: [
          {
            id: 't1',
            assignee: 'خالد عمر',
            state: 'completed',
            actedAt: '2026-11-22T09:00:00Z',
            comment: 'موافق',
          },
          { id: 't2', assignee: 'منى سالم', state: 'pending' },
          { id: 't3', assignee: 'فهد العتيبي', state: 'pending' },
        ],
      },
      { id: 's6', name: 'الإدارة المالية', state: 'pending', parallel: false, tasks: [] },
    ]);
  }

  override submit(): Observable<void> {
    return this.reply(undefined);
  }

  override cancel(): Observable<void> {
    return this.reply(undefined);
  }

  private reply<T>(value: T): Observable<T> {
    return of(value).pipe(delay(400));
  }
}
