import { DIALOG_DATA } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { WorkflowGateway } from '@shared/business/workflow/workflow-gateway';
import { WorkflowProgressTimeline } from '@shared/business/workflow/workflow-progress-timeline/workflow-progress-timeline';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { Icon } from '@shared/ui/icon/icon';
import { Spinner } from '@shared/ui/spinner/spinner';
import { EmptyState } from '@shared/ui/state/empty-state/empty-state';
import { ErrorState } from '@shared/ui/state/error-state/error-state';
import { Tab, Tabs } from '@shared/ui/tabs/tabs';
import { ApprovalInboxGateway } from '../../application/approval-inbox-gateway';
import { DetailValue, PendingRequest } from '../../domain/pending-request.model';

export interface RequestDetailsData {
  readonly request: PendingRequest;
}

type TableRows = readonly Readonly<Record<string, string>>[];

/** Request details and its workflow history, side by side in two tabs. */
@Component({
  selector: 'app-request-details-dialog',
  imports: [
    DialogShell,
    EmptyState,
    ErrorState,
    Icon,
    Spinner,
    Tab,
    Tabs,
    TranslocoPipe,
    WorkflowProgressTimeline,
  ],
  templateUrl: './request-details-dialog.html',
  styleUrl: './request-details-dialog.scss',
})
export class RequestDetailsDialog {
  protected readonly data = inject<RequestDetailsData>(DIALOG_DATA);
  private readonly inbox = inject(ApprovalInboxGateway);
  private readonly workflow = inject(WorkflowGateway);

  protected readonly tab = signal<string | null>('details');
  protected readonly details = rxResource({ stream: () => this.inbox.details(this.data.request) });
  protected readonly progress = rxResource({
    params: () => (this.tab() === 'history' ? this.data.request.requestId : undefined),
    stream: ({ params }) => this.workflow.progress(params),
  });

  protected isTable(value: DetailValue): value is TableRows {
    return Array.isArray(value);
  }

  protected columns(rows: TableRows): string[] {
    return Object.keys(rows[0] ?? {});
  }

  protected text(value: DetailValue): string {
    return value === null || value === '' ? '—' : String(value);
  }
}
