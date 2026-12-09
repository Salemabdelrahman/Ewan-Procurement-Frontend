import { Component, signal } from '@angular/core';
import { WorkflowRequestStatus } from '@shared/business/workflow/workflow-progress.model';
import {
  WorkflowRequestActions,
  WorkflowRequestChange,
} from '@shared/business/workflow/workflow-request-actions/workflow-request-actions';
import { Badge } from '@shared/ui/badge/badge';
import { Card } from '@shared/ui/card/card';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { Tone } from '@shared/models/tone';

interface Row {
  readonly id: string;
  readonly code: string;
  readonly requester: string;
  readonly status: WorkflowRequestStatus;
}

const TONE: Readonly<Record<WorkflowRequestStatus, Tone>> = {
  draft: 'neutral',
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
  cancelled: 'neutral',
};

/** Demo labels; real pages show their own document status. */
const LABEL: Readonly<Record<WorkflowRequestStatus, string>> = {
  draft: 'مسودة',
  pending: 'قيد الموافقة',
  approved: 'موافق عليه',
  rejected: 'مرفوض',
  cancelled: 'ملغي',
};

/**
 * A request list with the row actions of the HR request screens:
 * history always, submit for drafts, cancel for drafts and waiting requests.
 */
@Component({
  selector: 'app-workflow-requests-section',
  imports: [Badge, Card, DataTable, DataTableCell, WorkflowRequestActions],
  templateUrl: './workflow-requests-section.html',
  styleUrl: '../styles/section.scss',
})
export class WorkflowRequestsSection {
  protected readonly tone = TONE;
  protected readonly label = LABEL;
  protected readonly rows = signal<readonly Row[]>([
    { id: 'req-11', code: '26110002', requester: 'محمد حسين صالح غنيم', status: 'approved' },
    { id: 'req-12', code: '26110001', requester: 'سالم خالد العمري', status: 'draft' },
    { id: 'req-13', code: '26100007', requester: 'سابين ماغراتي', status: 'pending' },
    { id: 'req-14', code: '26100006', requester: 'موقف الخصم من المكتب', status: 'rejected' },
    { id: 'req-15', code: '26100005', requester: 'الخصم على المكتب', status: 'cancelled' },
  ]);
  protected readonly rowKey = (row: Row) => row.id;
  protected readonly columns: readonly ColumnDef<Row>[] = [
    { key: 'code', header: 'Request number', value: (row) => row.code },
    { key: 'requester', header: 'Requester', value: (row) => row.requester },
    { key: 'status', header: 'Workflow status' },
    { key: 'actions', header: 'Actions', width: '9rem' },
  ];

  protected update(row: Row, change: WorkflowRequestChange): void {
    const status: WorkflowRequestStatus = change === 'submitted' ? 'pending' : 'cancelled';
    this.rows.update((rows) =>
      rows.map((item) => (item.id === row.id ? { ...item, status } : item)),
    );
  }
}
