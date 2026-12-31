import {
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  untracked,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { PermissionChecker } from '@shared/utils/permission-checker';
import { WorkflowActionBar } from '../workflow-action-bar/workflow-action-bar';
import { WorkflowDecisionFlow } from '../workflow-decision-flow';
import { WorkflowDecisionResult } from '../workflow-decision-result/workflow-decision-result';
import { WorkflowGateway } from '../workflow-gateway';
import { WorkflowStageTabs } from '../workflow-stage-tabs/workflow-stage-tabs';
import {
  toStageFilter,
  WorkflowAction,
  WorkflowDecisionOutcome,
  WorkflowEntityRef,
  WorkflowStageFilter,
} from '../workflow.model';

@Component({
  selector: 'app-workflow-panel',
  imports: [
    Alert,
    Button,
    Skeleton,
    TranslocoPipe,
    WorkflowActionBar,
    WorkflowDecisionResult,
    WorkflowStageTabs,
  ],
  providers: [WorkflowDecisionFlow],
  templateUrl: './workflow-panel.html',
  styleUrl: './workflow-panel.scss',
})
export class WorkflowPanel {
  readonly definitionKey = input.required<string>();
  readonly selection = input<readonly WorkflowEntityRef[]>([]);
  /** Id of the list the stages filter, for screen readers. */
  readonly listId = input('');
  readonly stageChange = output<WorkflowStageFilter>();
  readonly completed = output<readonly WorkflowDecisionOutcome[]>();

  protected readonly flow = inject(WorkflowDecisionFlow);
  private readonly gateway = inject(WorkflowGateway);
  private readonly permissions = inject(PermissionChecker);

  protected readonly definition = rxResource({
    params: () => this.definitionKey(),
    stream: ({ params }) => this.gateway.definition(params),
  });
  protected readonly groups = computed(() =>
    this.definition.hasValue() ? this.definition.value().groups : [],
  );
  protected readonly groupId = linkedSignal(() => this.groups().at(0)?.id ?? null);
  protected readonly stageId = linkedSignal(() => {
    const group = this.groups().find((item) => item.id === this.groupId());
    return group?.stages.at(0)?.id ?? null;
  });
  protected readonly stage = computed(() =>
    this.groups()
      .find((group) => group.id === this.groupId())
      ?.stages.find((stage) => stage.id === this.stageId()),
  );
  protected readonly actions = computed(() =>
    (this.stage()?.actions ?? []).filter(
      (action) => !action.permission || this.permissions.has(action.permission),
    ),
  );

  constructor() {
    effect(() => {
      const stage = this.stage();
      if (stage && this.definition.hasValue()) {
        const filter = toStageFilter(untracked(this.definition.value), stage);
        untracked(() => this.stageChange.emit(filter));
      }
    });
  }

  protected async decide(action: WorkflowAction): Promise<void> {
    const outcomes = await this.flow.decide(action, this.selection());
    if (outcomes) {
      this.completed.emit(outcomes);
    }
  }

  protected openHistory(): void {
    const [entity] = this.selection();
    const stage = this.stage();
    if (entity && stage) {
      this.flow.openHistory(entity, stage.definitionId);
    }
  }
}
