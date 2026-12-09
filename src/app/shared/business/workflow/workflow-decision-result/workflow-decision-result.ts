import { Component, computed, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { IconButton } from '@shared/ui/button/icon-button/icon-button';
import { WorkflowDecisionOutcome } from '../workflow.model';

/** After an action on several documents: which ones moved and which ones did not. */
@Component({
  selector: 'app-workflow-decision-result',
  imports: [Alert, IconButton, TranslocoPipe],
  templateUrl: './workflow-decision-result.html',
  styleUrl: './workflow-decision-result.scss',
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
