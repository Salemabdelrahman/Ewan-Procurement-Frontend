import { DIALOG_DATA } from '@angular/cdk/dialog';
import { Component, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { Icon } from '@shared/ui/icon/icon';
import { Spinner } from '@shared/ui/spinner/spinner';
import { EmptyState } from '@shared/ui/state/empty-state/empty-state';
import { ErrorState } from '@shared/ui/state/error-state/error-state';
import { WorkflowAdminGateway } from '../../application/workflow-admin-gateway';
import { WorkflowDefinitionSummary } from '../../domain/workflow-admin.model';

export interface DefinitionStepsData {
  readonly definition: WorkflowDefinitionSummary;
}

/** Ordered steps of a workflow with their time limit, units and skip condition. */
@Component({
  selector: 'app-definition-steps-dialog',
  imports: [DialogShell, EmptyState, ErrorState, Icon, Spinner, TranslocoPipe],
  templateUrl: './definition-steps-dialog.html',
  styleUrl: './definition-steps-dialog.scss',
})
export class DefinitionStepsDialog {
  protected readonly data = inject<DefinitionStepsData>(DIALOG_DATA);
  private readonly gateway = inject(WorkflowAdminGateway);
  protected readonly steps = rxResource({
    stream: () => this.gateway.definitionSteps(this.data.definition.id),
  });
}
