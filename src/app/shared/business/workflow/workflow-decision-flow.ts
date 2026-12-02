import { inject, Injectable, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { uuid } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { WorkflowGateway } from './workflow-gateway';
import {
  WorkflowHistoryData,
  WorkflowHistoryDialog,
} from './workflow-history-dialog/workflow-history-dialog';
import {
  localName,
  WorkflowAction,
  WorkflowDecisionOutcome,
  WorkflowEntityRef,
} from './workflow.model';

/**
 * One decision from the button to the result: ask for the comment, send it once, keep the result.
 * Provided by each component that uses it, so two lists on one page do not share state.
 */
@Injectable()
export class WorkflowDecisionFlow {
  private readonly gateway = inject(WorkflowGateway);
  private readonly dialogs = inject(DialogService);
  private readonly language = inject(TranslocoService).activeLang;

  private readonly working = signal(false);
  private readonly result = signal<readonly WorkflowDecisionOutcome[] | null>(null);
  readonly busy = this.working.asReadonly();
  readonly outcomes = this.result.asReadonly();

  /** Resolves with the outcomes, or `null` when the user cancelled or the request failed. */
  async decide(
    action: WorkflowAction,
    entities: readonly WorkflowEntityRef[],
  ): Promise<readonly WorkflowDecisionOutcome[] | null> {
    if (this.working() || entities.length === 0) {
      return null;
    }
    const comment = await this.dialogs.askReason({
      titleKey: 'workflow.dialog.action',
      messageKey: 'workflow.dialog.count',
      params: { action: localName(action, this.language()), count: entities.length },
      labelKey: action.commentRequired ? 'workflow.comment' : 'workflow.commentOptional',
      required: action.commentRequired,
      tone: action.kind === 'reject' ? 'danger' : 'brand',
    });
    if (comment === null) {
      return null;
    }
    this.working.set(true);
    try {
      const outcomes = await firstValueFrom(
        this.gateway.decide({
          entities,
          stageId: action.stageId,
          actionId: action.id,
          comment,
          requestId: uuid(),
        }),
      );
      this.result.set(outcomes);
      return outcomes;
    } catch {
      // The error interceptor has already told the user why.
      return null;
    } finally {
      this.working.set(false);
    }
  }

  clearOutcomes(): void {
    this.result.set(null);
  }

  openHistory(entity: WorkflowEntityRef, definitionId: string): void {
    this.dialogs.open<void, WorkflowHistoryData>(WorkflowHistoryDialog, {
      data: { code: entity.code, load: () => this.gateway.history(entity.id, definitionId) },
      size: 'lg',
    });
  }
}
