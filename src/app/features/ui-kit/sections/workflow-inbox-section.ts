import { Component, inject, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { WorkflowDecisionFlow } from '@shared/business/workflow/workflow-decision-flow';
import { WorkflowDecisionResult } from '@shared/business/workflow/workflow-decision-result';
import { WorkflowTaskCard, WorkflowTaskView } from '@shared/business/workflow/workflow-task-card';
import { WorkflowTaskGroup } from '@shared/business/workflow/workflow-task-group';
import { WorkflowAction } from '@shared/business/workflow/workflow.model';
import { EmptyState } from '@shared/ui/state/empty-state';

interface TaskGroup {
  readonly id: string;
  readonly heading: string;
  readonly expanded: boolean;
  readonly tasks: readonly WorkflowTaskView[];
}

const decisions = (stageId: string): WorkflowAction[] => [
  {
    id: 'approve',
    stageId,
    kind: 'approve',
    nameAr: 'موافق',
    nameEn: 'Approve',
    commentRequired: false,
  },
  { id: 'reject', stageId, kind: 'reject', nameAr: 'رفض', nameEn: 'Reject', commentRequired: true },
];

const task = (
  id: string,
  number: string,
  title: string,
  subtitle: string,
  step: string,
): WorkflowTaskView => ({
  id,
  number,
  title,
  subtitle,
  step,
  createdOn: '2026-11-18',
  dueOn: '2026-11-19',
  actions: decisions('manager'),
});

/**
 * Pending approvals of the current user, grouped by document type (like the HR "pending
 * requests" page). Decisions and history go through the development workflow gateway.
 */
@Component({
  selector: 'app-workflow-inbox-section',
  imports: [EmptyState, TranslocoPipe, WorkflowDecisionResult, WorkflowTaskCard, WorkflowTaskGroup],
  providers: [WorkflowDecisionFlow],
  template: `
    <h2 class="page-title">{{ 'workflow.inbox.title' | transloco }}</h2>
    @if (flow.outcomes(); as outcomes) {
      <app-workflow-decision-result [outcomes]="outcomes" (dismissed)="flow.clearOutcomes()" />
    }
    @for (group of groups(); track group.id) {
      <app-workflow-task-group
        [heading]="group.heading"
        [count]="group.tasks.length"
        [expanded]="group.expanded"
      >
        @for (item of group.tasks; track item.id) {
          <app-workflow-task-card
            [task]="item"
            [busy]="flow.busy()"
            (viewed)="flow.openHistory({ id: item.id, code: item.number }, 'requisition-flow')"
            (triggered)="decide(group.id, item, $event)"
          />
        } @empty {
          <app-empty-state icon="empty" [heading]="'workflow.inbox.empty' | transloco" />
        }
      </app-workflow-task-group>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--space-4);
    }

    .page-title {
      padding: var(--space-5) var(--space-6);
      border: 1px solid var(--color-divider);
      border-radius: var(--radius-xl);
      background: var(--color-surface);
      font-size: var(--text-2xl);
      font-weight: 700;
    }
  `,
})
export class WorkflowInboxSection {
  protected readonly flow = inject(WorkflowDecisionFlow);
  protected readonly groups = signal<readonly TaskGroup[]>([
    {
      id: 'requisitions',
      heading: 'طلبات الاحتياج',
      expanded: true,
      tasks: [
        task(
          'req-1',
          '202611186114',
          'أحمد عبدالنبي أحمد سليمان',
          'القسم: تقنية المعلومات',
          'المدير المباشر',
        ),
        task(
          'req-2',
          '202611186115',
          'سارة محمد العتيبي',
          'القسم: الموارد البشرية',
          'المدير المباشر',
        ),
        task('req-7', '202611186117', 'خالد عمر الشهري', 'القسم: المستودعات', 'المدير المباشر'),
      ],
    },
    {
      id: 'orders',
      heading: 'أوامر الشراء',
      expanded: false,
      tasks: [
        task(
          'po-1',
          'PO-2026-0041',
          'مؤسسة النخبة للتوريدات',
          'قيمة الأمر: 12,500 ر.س',
          'لجنة المشتريات',
        ),
        task(
          'po-2',
          'PO-2026-0042',
          'شركة الأفق التجارية',
          'قيمة الأمر: 4,200 ر.س',
          'مدير المشتريات',
        ),
      ],
    },
  ]);

  /** A task leaves the list once its document moved; a refused one stays. */
  protected async decide(
    groupId: string,
    item: WorkflowTaskView,
    action: WorkflowAction,
  ): Promise<void> {
    const outcomes = await this.flow.decide(action, [{ id: item.id, code: item.number }]);
    if (outcomes?.[0]?.changed) {
      this.groups.update((groups) =>
        groups.map((group) =>
          group.id === groupId
            ? { ...group, tasks: group.tasks.filter((entry) => entry.id !== item.id) }
            : group,
        ),
      );
    }
  }
}
