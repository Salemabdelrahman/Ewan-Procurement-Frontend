import { Component, computed, signal } from '@angular/core';
import { DocumentWorkflow } from '@shared/business/workflow/document-workflow/document-workflow';
import { WorkflowPanel } from '@shared/business/workflow/workflow-panel/workflow-panel';
import {
  WorkflowDecisionOutcome,
  WorkflowEntityRef,
  WorkflowStageFilter,
} from '@shared/business/workflow/workflow.model';
import { Card } from '@shared/ui/card/card';
import { DataTable, RowKey } from '@shared/ui/data-table/data-table';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { PermissionChecker } from '@shared/utils/permission-checker';

interface Row {
  readonly id: string;
  readonly code: string;
  readonly requester: string;
  readonly statusId: string;
}

const ROWS: readonly Row[] = Array.from({ length: 9 }, (_, index) => ({
  id: `req-${index + 1}`,
  code: `PR-2026-000${index + 1}`,
  requester: ['أحمد علي', 'سارة محمد', 'خالد عمر'][index % 3],
  statusId: ['PendingManager', 'PendingBudget', 'Approved'][index % 3],
}));

/**
 * Uses the development workflow gateway. Codes ending with 7 are refused by it.
 * The demo user may not use `budget.review`, to show that such actions are hidden.
 */
@Component({
  selector: 'app-workflow-section',
  imports: [Card, DataTable, DocumentWorkflow, WorkflowPanel],
  providers: [
    { provide: PermissionChecker, useValue: { has: (p: string) => p !== 'budget.review' } },
  ],
  templateUrl: './workflow-section.html',
  styleUrls: ['../styles/section.scss', './workflow-section.scss'],
})
export class WorkflowSection {
  protected readonly filter = signal<WorkflowStageFilter | null>(null);
  protected readonly selection = signal<ReadonlySet<RowKey>>(new Set());
  protected readonly last = signal('-');
  protected readonly document: WorkflowEntityRef = { id: 'req-1', code: 'PR-2026-0001' };

  protected readonly rowKey = (row: Row) => row.id;
  protected readonly columns: readonly ColumnDef<Row>[] = [
    { key: 'code', header: 'Number', value: (row) => row.code },
    { key: 'requester', header: 'Requester', value: (row) => row.requester },
    { key: 'status', header: 'Status id', value: (row) => row.statusId },
  ];

  /** A real page sends `criteria` to the server; the demo filters in memory. */
  protected readonly rows = computed(() => {
    const status = this.filter()?.stage.statusId;
    return status ? ROWS.filter((row) => row.statusId === status) : ROWS;
  });
  protected readonly selectedRefs = computed<WorkflowEntityRef[]>(() =>
    this.rows()
      .filter((row) => this.selection().has(row.id))
      .map((row) => ({ id: row.id, code: row.code })),
  );
  protected readonly criteria = computed(() =>
    JSON.stringify(this.filter()?.criteria.map((item) => `${item.field}=${item.value}`) ?? []),
  );

  protected onStage(filter: WorkflowStageFilter): void {
    this.filter.set(filter);
    this.selection.set(new Set());
  }

  protected onCompleted(outcomes: readonly WorkflowDecisionOutcome[]): void {
    this.last.set(outcomes.map((item) => `${item.code}:${item.changed}`).join(', '));
    this.selection.set(new Set());
  }
}
