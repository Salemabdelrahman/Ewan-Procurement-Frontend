import { DIALOG_DATA } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { WorkflowProgressTimeline } from '@shared/business/workflow/workflow-progress-timeline/workflow-progress-timeline';
import { WorkflowTimeline } from '@shared/business/workflow/workflow-timeline/workflow-timeline';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { Spinner } from '@shared/ui/spinner/spinner';
import { ErrorState } from '@shared/ui/state/error-state/error-state';
import { Tab, Tabs } from '@shared/ui/tabs/tabs';
import { ApprovalInboxGateway } from '../../application/approval-inbox-gateway';
import { PendingRequest, RequestDetails } from '../../domain/pending-request.model';

export interface RequestDetailsData {
  readonly request: PendingRequest;
}

interface Field {
  readonly labelKey: string;
  readonly value: string;
}

@Component({
  selector: 'app-request-details-dialog',
  imports: [
    DialogShell,
    ErrorState,
    Spinner,
    Tab,
    Tabs,
    TranslocoPipe,
    WorkflowProgressTimeline,
    WorkflowTimeline,
  ],
  templateUrl: './request-details-dialog.html',
  styleUrl: './request-details-dialog.scss',
})
export class RequestDetailsDialog {
  protected readonly data = inject<RequestDetailsData>(DIALOG_DATA);
  private readonly inbox = inject(ApprovalInboxGateway);

  protected readonly tab = signal<string | null>('details');
  protected readonly details = rxResource({ stream: () => this.inbox.details(this.data.request) });
  protected readonly fields = computed(() =>
    this.details.hasValue() ? toFields(this.data.request, this.details.value()) : [],
  );
}

function toFields(request: PendingRequest, details: RequestDetails): readonly Field[] {
  const amount =
    details.amount === null
      ? null
      : `${details.amount.toLocaleString('en-US')} ${details.currencyCode ?? ''}`.trim();
  const fields: readonly [string, string | null][] = [
    ['requester', request.requesterName],
    ['createdOn', request.createdAt.slice(0, 10)],
    ['warehouse', details.warehouseName],
    ['supplier', details.supplierName],
    ['amount', amount],
    ['purpose', details.purpose],
  ];
  return fields
    .filter((field): field is [string, string] => !!field[1])
    .map(([key, value]) => ({ labelKey: `approvals.details.${key}`, value }));
}
