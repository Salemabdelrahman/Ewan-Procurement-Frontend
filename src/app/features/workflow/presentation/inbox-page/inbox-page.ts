import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import {
  WorkflowTaskCard,
  WorkflowTaskView,
} from '@shared/business/workflow/workflow-task-card/workflow-task-card';
import { WorkflowTaskGroup } from '@shared/business/workflow/workflow-task-group/workflow-task-group';
import { WorkflowAction } from '@shared/business/workflow/workflow.model';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { SearchInput } from '@shared/ui/search-input/search-input';
import { Spinner } from '@shared/ui/spinner/spinner';
import { EmptyState } from '@shared/ui/state/empty-state/empty-state';
import { ErrorState } from '@shared/ui/state/error-state/error-state';
import { ToastService } from '@shared/ui/toast/toast-service';
import { firstValueFrom } from 'rxjs';
import { ApprovalInboxGateway } from '../../application/approval-inbox-gateway';
import { documentTypeKey } from '../../domain/document-type';
import {
  groupByType,
  matchingNumber,
  PendingRequest,
  RequestDecision,
} from '../../domain/pending-request.model';
import { DelegationDialog } from '../delegation-dialog/delegation-dialog';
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
    id: 'return',
    stageId: '',
    kind: 'return',
    nameAr: 'إرجاع للتعديل',
    nameEn: 'Return',
    commentRequired: true,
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

@Component({
  selector: 'app-inbox-page',
  imports: [
    Badge,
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
  readonly requestCode = input<string>();

  private readonly gateway = inject(ApprovalInboxGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly code = linkedSignal(() => this.requestCode() ?? '');
  protected readonly busyId = signal<string | null>(null);
  protected readonly requests = rxResource({ stream: () => this.gateway.pending() });
  protected readonly groups = computed(() =>
    groupByType(matchingNumber(this.requests.value() ?? [], this.code())).map((group) => ({
      documentType: group.documentType,
      labelKey: documentTypeKey(group.documentType),
      views: group.items.map((item) => ({ item, view: toView(item) })),
    })),
  );
  protected readonly openGroup = linkedSignal<string | null>(
    () => this.groups()[0]?.documentType ?? null,
  );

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

  protected openDelegations(): void {
    this.dialogs
      .open<void>(DelegationDialog, { size: 'md' })
      .closed.subscribe(() => this.requests.reload());
  }

  protected async decide(request: PendingRequest, action: WorkflowAction): Promise<void> {
    const decision = action.id as RequestDecision;
    const required = decision !== 'approve';
    const comment = await this.dialogs.askReason({
      titleKey: `approvals.pending.${decision}Title`,
      messageKey: 'approvals.pending.decisionMessage',
      params: { code: request.number },
      labelKey: `approvals.pending.${decision}Reason`,
      confirmKey: `approvals.pending.${decision}`,
      required,
      tone: decision === 'reject' ? 'danger' : 'brand',
    });
    if (comment === null) {
      return;
    }
    this.busyId.set(request.id);
    try {
      await firstValueFrom(this.gateway.decide(request, decision, comment));
      this.toasts.success(`approvals.pending.${decision}Done`);
    } catch (error) {
      const failure = mapHttpError(error);
      if (failure.detail) {
        this.toasts.show({ tone: 'danger', text: failure.detail });
      } else {
        this.toasts.error(failure.messageKey);
      }
    } finally {
      this.busyId.set(null);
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
}

function toView(request: PendingRequest): WorkflowTaskView {
  return {
    id: request.id,
    number: request.number,
    title: request.requesterName,
    subtitle: request.amount ? request.amount.toLocaleString('en-US') : undefined,
    step: request.stepName,
    createdOn: request.createdAt.slice(0, 10),
    dueOn: request.dueAt.slice(0, 10),
    actions: DECISIONS,
  };
}
