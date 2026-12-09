import { Component, computed, inject, input, output } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { PermissionChecker } from '@shared/utils/permission-checker';
import { WorkflowActionBar } from '../workflow-action-bar/workflow-action-bar';
import { WorkflowDecisionFlow } from '../workflow-decision-flow';
import { WorkflowGateway } from '../workflow-gateway';
import {
  localName,
  WorkflowAction,
  WorkflowDecisionOutcome,
  WorkflowEntityRef,
} from '../workflow.model';

/**
 * Workflow actions on a details page: the stage where this document is now, its actions
 * and its history. The page decides what happens after a decision (for example go back).
 */
@Component({
  selector: 'app-document-workflow',
  imports: [Badge, Button, Skeleton, TranslocoPipe, WorkflowActionBar],
  providers: [WorkflowDecisionFlow],
  templateUrl: './document-workflow.html',
  styleUrl: './document-workflow.scss',
})
export class DocumentWorkflow {
  readonly entity = input.required<WorkflowEntityRef>();
  readonly decided = output<WorkflowDecisionOutcome>();

  protected readonly flow = inject(WorkflowDecisionFlow);
  private readonly gateway = inject(WorkflowGateway);
  private readonly permissions = inject(PermissionChecker);
  private readonly language = inject(TranslocoService).activeLang;

  protected readonly stage = rxResource({
    params: () => this.entity().id,
    stream: ({ params }) => this.gateway.currentStage(params),
  });
  protected readonly stageName = computed(() =>
    this.stage.hasValue() ? localName(this.stage.value(), this.language()) : '',
  );
  protected readonly actions = computed(() =>
    this.stage.hasValue()
      ? this.stage
          .value()
          .actions.filter((action) => !action.permission || this.permissions.has(action.permission))
      : [],
  );

  protected async decide(action: WorkflowAction): Promise<void> {
    const outcomes = await this.flow.decide(action, [this.entity()]);
    const [outcome] = outcomes ?? [];
    if (outcome) {
      this.flow.clearOutcomes();
      this.stage.reload();
      this.decided.emit(outcome);
    }
  }

  protected openHistory(): void {
    if (this.stage.hasValue()) {
      this.flow.openHistory(this.entity(), this.stage.value().definitionId);
    }
  }
}
