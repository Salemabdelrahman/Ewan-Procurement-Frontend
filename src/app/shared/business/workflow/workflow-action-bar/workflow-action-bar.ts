import { booleanAttribute, Component, computed, inject, input, output } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { Button, ButtonVariant } from '@shared/ui/button/button';
import { IconName } from '@shared/ui/icon/icon-registry';
import { ACTION_STYLE, localName, WorkflowAction, WorkflowActionKind } from '../workflow.model';

const VARIANT: Partial<Record<WorkflowActionKind, ButtonVariant>> = {
  approve: 'success',
  reject: 'danger',
};

/** Buttons for the actions configured on a stage. The caller passes only allowed actions. */
@Component({
  selector: 'app-workflow-action-bar',
  imports: [Button],
  templateUrl: './workflow-action-bar.html',
  styleUrl: './workflow-action-bar.scss',
})
export class WorkflowActionBar {
  readonly actions = input.required<readonly WorkflowAction[]>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly busy = input(false, { transform: booleanAttribute });
  readonly triggered = output<WorkflowAction>();

  private readonly language = inject(TranslocoService).activeLang;
  protected readonly items = computed(() =>
    this.actions().map((action) => ({
      action,
      label: localName(action, this.language()),
      variant: (action.kind && VARIANT[action.kind]) ?? ('secondary' as ButtonVariant),
      icon: (action.kind ? ACTION_STYLE[action.kind].icon : undefined) as IconName | undefined,
    })),
  );
}
