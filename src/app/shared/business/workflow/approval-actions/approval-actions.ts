import { booleanAttribute, Component, inject, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '@shared/ui/button/button';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { WorkflowDecision, WorkflowDecisionEvent } from '../workflow.model';

/**
 * Approve / return / reject buttons. Reject and return always ask for a reason.
 * The server decides which decisions are allowed and checks them again.
 */
@Component({
  selector: 'app-approval-actions',
  imports: [Button, TranslocoPipe],
  templateUrl: './approval-actions.html',
  styleUrl: './approval-actions.scss',
})
export class ApprovalActions {
  readonly allowed = input.required<readonly WorkflowDecision[]>();
  readonly busy = input(false, { transform: booleanAttribute });
  readonly decided = output<WorkflowDecisionEvent>();

  private readonly dialogs = inject(DialogService);

  protected async decide(decision: WorkflowDecision): Promise<void> {
    const comment = await this.dialogs.askReason({
      titleKey: `workflow.dialog.${decision}`,
      labelKey: decision === 'approve' ? 'workflow.commentOptional' : 'workflow.reason',
      confirmKey: `workflow.${decision}`,
      required: decision !== 'approve',
      tone: decision === 'reject' ? 'danger' : 'brand',
    });
    if (comment !== null) {
      this.decided.emit({ decision, comment });
    }
  }
}
