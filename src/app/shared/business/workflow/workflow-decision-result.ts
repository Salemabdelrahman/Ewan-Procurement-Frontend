import { Component, computed, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { IconButton } from '@shared/ui/button/icon-button';
import { WorkflowDecisionOutcome } from './workflow.model';

/** After an action on several documents: which ones moved and which ones did not. */
@Component({
  selector: 'app-workflow-decision-result',
  imports: [Alert, IconButton, TranslocoPipe],
  template: `
    @if (changed().length) {
      <app-alert tone="success" [heading]="'workflow.result.changed' | transloco">
        <bdi class="codes">{{ changed().join('، ') }}</bdi>
      </app-alert>
    }
    @if (unchanged().length) {
      <app-alert tone="danger" [heading]="'workflow.result.unchanged' | transloco">
        <bdi class="codes">{{ unchanged().join('، ') }}</bdi>
      </app-alert>
    }
    <button
      appIconButton
      class="dismiss"
      icon="close"
      [label]="'workflow.result.dismiss' | transloco"
      (click)="dismissed.emit()"
    ></button>
  `,
  styles: `
    :host {
      position: relative;
      display: grid;
      gap: var(--space-2);
      padding-inline-end: var(--space-10);
    }

    .dismiss {
      position: absolute;
      inset-block-start: 0;
      inset-inline-end: 0;
    }

    .codes {
      overflow-wrap: anywhere;
    }
  `,
})
export class WorkflowDecisionResult {
  readonly outcomes = input.required<readonly WorkflowDecisionOutcome[]>();
  readonly dismissed = output();

  protected readonly changed = computed(() =>
    this.outcomes()
      .filter((outcome) => outcome.changed)
      .map((outcome) => outcome.code),
  );
  protected readonly unchanged = computed(() =>
    this.outcomes()
      .filter((outcome) => !outcome.changed)
      .map((outcome) => outcome.code),
  );
}
