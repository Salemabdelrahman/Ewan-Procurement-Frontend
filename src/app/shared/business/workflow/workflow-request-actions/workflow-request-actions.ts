import { Component, computed, inject, input, output, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconButton } from '@shared/ui/button/icon-button/icon-button';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { ToastService } from '@shared/ui/toast/toast-service';
import { firstValueFrom } from 'rxjs';
import { WorkflowGateway } from '../workflow-gateway';
import {
  WorkflowProgressData,
  WorkflowProgressDialog,
} from '../workflow-progress-dialog/workflow-progress-dialog';
import { WorkflowRequestStatus } from '../workflow-progress.model';
import { WorkflowEntityRef } from '../workflow.model';

export type WorkflowRequestChange = 'submitted' | 'cancelled';

/**
 * Row actions of a request list, as in the HR request screens:
 * history always, submit while it is a draft, cancel while it is a draft or waiting.
 */
@Component({
  selector: 'app-workflow-request-actions',
  imports: [IconButton, TranslocoPipe],
  templateUrl: './workflow-request-actions.html',
  styleUrl: './workflow-request-actions.scss',
})
export class WorkflowRequestActions {
  readonly request = input.required<WorkflowEntityRef>();
  readonly status = input.required<WorkflowRequestStatus>();
  readonly changed = output<WorkflowRequestChange>();

  private readonly gateway = inject(WorkflowGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toasts = inject(ToastService);

  protected readonly busy = signal(false);
  protected readonly canSubmit = computed(() => this.status() === 'draft');
  protected readonly canCancel = computed(
    () => this.status() === 'draft' || this.status() === 'pending',
  );

  protected openHistory(): void {
    const request = this.request();
    this.dialogs.open<void, WorkflowProgressData>(WorkflowProgressDialog, {
      data: { code: request.code, load: () => this.gateway.progress(request.id) },
      size: 'lg',
    });
  }

  protected async submit(): Promise<void> {
    const confirmed = await this.dialogs.confirm({
      titleKey: 'workflow.request.submitTitle',
      messageKey: 'workflow.request.submitMessage',
      params: { code: this.request().code },
      confirmKey: 'workflow.request.submit',
    });
    if (confirmed && (await this.run(() => this.gateway.submit(this.request().id)))) {
      this.toasts.success('workflow.request.submitted');
      this.changed.emit('submitted');
    }
  }

  protected async cancel(): Promise<void> {
    const reason = await this.dialogs.askReason({
      titleKey: 'workflow.request.cancelTitle',
      messageKey: 'workflow.request.cancelMessage',
      params: { code: this.request().code },
      confirmKey: 'workflow.request.cancel',
      tone: 'danger',
    });
    if (reason !== null && (await this.run(() => this.gateway.cancel(this.request().id, reason)))) {
      this.toasts.success('workflow.request.cancelled');
      this.changed.emit('cancelled');
    }
  }

  private async run(action: () => ReturnType<WorkflowGateway['submit']>): Promise<boolean> {
    this.busy.set(true);
    try {
      await firstValueFrom(action());
      return true;
    } catch {
      // The error interceptor has already told the user why.
      return false;
    } finally {
      this.busy.set(false);
    }
  }
}
