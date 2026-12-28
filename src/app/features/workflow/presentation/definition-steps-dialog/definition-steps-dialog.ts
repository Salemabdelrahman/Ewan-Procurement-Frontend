import { DIALOG_DATA } from '@angular/cdk/dialog';
import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { Icon } from '@shared/ui/icon/icon';
import { Spinner } from '@shared/ui/spinner/spinner';
import { EmptyState } from '@shared/ui/state/empty-state/empty-state';
import { ErrorState } from '@shared/ui/state/error-state/error-state';
import { WorkflowAdminGateway } from '../../application/workflow-admin-gateway';
import { DefinitionSummary } from '../../domain/workflow-admin.model';

export interface DefinitionStepsData {
  readonly definition: DefinitionSummary;
}

@Component({
  selector: 'app-definition-steps-dialog',
  imports: [DialogShell, EmptyState, ErrorState, Icon, Spinner, TranslocoPipe],
  templateUrl: './definition-steps-dialog.html',
  styleUrl: './definition-steps-dialog.scss',
})
export class DefinitionStepsDialog {
  protected readonly data = inject<DefinitionStepsData>(DIALOG_DATA);
  private readonly gateway = inject(WorkflowAdminGateway);
  protected readonly definition = rxResource({
    stream: () => this.gateway.definition(this.data.definition.id),
  });
  private readonly roles = rxResource({ stream: () => this.gateway.roles() });
  protected readonly steps = computed(() => {
    const roles = this.roles.hasValue() ? this.roles.value() : [];
    return (this.definition.hasValue() ? this.definition.value().steps : []).map((step) => ({
      ...step,
      approvers: roles.find((role) => role.name === step.role)?.approvers.join('، ') ?? '',
    }));
  });
}
