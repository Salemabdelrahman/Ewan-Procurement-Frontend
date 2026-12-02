import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import {
  WorkflowTaskCard,
  WorkflowTaskView,
} from '@shared/business/workflow/workflow-task-card/workflow-task-card';
import { WorkflowTaskGroup } from '@shared/business/workflow/workflow-task-group/workflow-task-group';
import { WorkflowAction } from '@shared/business/workflow/workflow.model';
import { Button } from '@shared/ui/button/button';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { SearchInput } from '@shared/ui/search-input/search-input';
import { Spinner } from '@shared/ui/spinner/spinner';
import { EmptyState } from '@shared/ui/state/empty-state/empty-state';
import { ErrorState } from '@shared/ui/state/error-state/error-state';
import { ToastService } from '@shared/ui/toast/toast-service';
import { firstValueFrom, Observable } from 'rxjs';
import { ApprovalInboxGateway } from '../../application/approval-inbox-gateway';
import { groupByType, PendingRequest } from '../../domain/pending-request.model';
import { ReassignDialog, ReassignDialogData } from '../reassign-dialog/reassign-dialog';
import {
  RequestDetailsData,
  RequestDetailsDialog,
} from '../request-details-dialog/request-details-dialog';

const DECISIONS: readonly WorkflowAction[] = [
  {
    id: 'approve',
    stageId: '',
    kind: 'approve',
    nameAr: 'موافق',
    nameEn: 'Approve',
    commentRequired: false,
  },
  {
    id: 'reject',
    stageId: '',
    kind: 'reject',
    nameAr: 'رفض',
    nameEn: 'Reject',
    commentRequired: true,
  },
];

/** Requests waiting for the current user, grouped by request type. */
@Component({
  selector: 'app-inbox-page',
  imports: [
    Button,
    EmptyState,
    ErrorState,
    PageHeader,
    SearchInput,
    Spinner,
    TranslocoPipe,
    WorkflowTaskCard,
    WorkflowTaskGroup,
  ],
  templateUrl: './inbox-page.html',
  styleUrl: '../styles/workflow-page.scss',
})
export class InboxPage {
  /** Query parameter: open the list filtered on one request number (links from notifications). */
  readonly requestCode = input<string>();

  private readonly gateway = inject(ApprovalInboxGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly code = linkedSignal(() => this.requestCode() ?? '');
  protected readonly busyId = signal<string | null>(null);
  protected readonly requests = rxResource({
    params: () => this.code(),
    stream: ({ params }) => this.gateway.pending(params || undefined),
  });
  protected readonly groups = computed(() =>
    groupByType(this.requests.value() ?? []).map((group) => ({
      ...group,
      views: group.items.map((item) => ({ item, view: toView(item) })),
    })),
  );

  /** The only open group. The first one opens when the list (re)loads, as in HR. */
  protected readonly openGroup = linkedSignal<string | null>(() => this.groups()[0]?.name ?? null);

  protected search(code: string): void {
    this.code.set(code);
    void this.router.navigate([], { queryParams: { requestCode: code || null }, replaceUrl: true });
  }

  protected openDetails(request: PendingRequest): void {
    this.dialogs.open<void, RequestDetailsData>(RequestDetailsDialog, {
      data: { request },
      size: 'lg',
    });
  }

  protected async decide(request: PendingRequest, action: WorkflowAction): Promise<void> {
    const approve = action.id === 'approve';
    const comment = await this.dialogs.askReason({
      titleKey: approve ? 'approvals.pending.approveTitle' : 'approvals.pending.rejectTitle',
      messageKey: 'approvals.pending.decisionMessage',
      params: { code: request.requestCode },
      labelKey: approve ? 'approvals.pending.approveReason' : 'approvals.pending.rejectReason',
      confirmKey: approve ? 'approvals.pending.approve' : 'approvals.pending.reject',
      required: !approve,
      tone: approve ? 'brand' : 'danger',
    });
    if (comment === null) {
      return;
    }
    const done = await this.run(request, () =>
      approve ? this.gateway.approve(request, comment) : this.gateway.reject(request, comment),
    );
    if (done) {
      this.toasts.success(approve ? 'approvals.pending.approved' : 'approvals.pending.rejected');
      this.requests.reload();
    }
  }

  protected reassign(request: PendingRequest): void {
    this.dialogs
      .open<boolean, ReassignDialogData>(ReassignDialog, { data: { request }, size: 'sm' })
      .closed.subscribe((done) => {
        if (done) {
          this.toasts.success('approvals.reassign.done');
          this.requests.reload();
        }
      });
  }

  private async run(request: PendingRequest, action: () => Observable<void>): Promise<boolean> {
    this.busyId.set(request.id);
    try {
      await firstValueFrom(action());
      return true;
    } catch {
      // The error interceptor has already told the user why.
      return false;
    } finally {
      this.busyId.set(null);
    }
  }
}

function toView(request: PendingRequest): WorkflowTaskView {
  return {
    id: request.id,
    number: request.requestCode,
    title: request.requesterName,
    subtitle: request.unitName ?? undefined,
    step: request.stepName,
    createdOn: request.createdAt.slice(0, 10),
    dueOn: request.dueAt?.slice(0, 10),
    actions: request.canReject ? DECISIONS : DECISIONS.filter((action) => action.kind !== 'reject'),
  };
}
