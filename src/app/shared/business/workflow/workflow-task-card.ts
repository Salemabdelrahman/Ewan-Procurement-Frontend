import { booleanAttribute, Component, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconButton } from '@shared/ui/button/icon-button';
import { Icon } from '@shared/ui/icon/icon';
import { WorkflowActionBar } from './workflow-action-bar';
import { WorkflowAction } from './workflow.model';

/** What the card shows of one approval task. Built by the page from its own data. */
export interface WorkflowTaskView {
  readonly id: string;
  /** Document number, for example the request number. */
  readonly number: string;
  /** Main line, usually the requester. */
  readonly title: string;
  /** Second line, for example the department. */
  readonly subtitle?: string;
  /** Step waiting for the current user, already in the user's language. */
  readonly step: string;
  /** Dates already formatted for display. */
  readonly createdOn: string;
  readonly dueOn?: string;
  readonly actions: readonly WorkflowAction[];
}

/** One pending approval: number, who asked, the waiting step, dates and the decisions. */
@Component({
  selector: 'app-workflow-task-card',
  imports: [Icon, IconButton, TranslocoPipe, WorkflowActionBar],
  template: `
    <header class="head">
      <div class="who">
        <span class="number u-numeric"
          ><app-icon name="requisition" [size]="16" />{{ task().number }}</span
        >
        <h3 class="title">{{ task().title }}</h3>
        @if (task().subtitle) {
          <p class="subtitle">{{ task().subtitle }}</p>
        }
      </div>
      <button
        appIconButton
        class="view"
        icon="eye"
        [label]="'workflow.task.view' | transloco"
        (click)="viewed.emit()"
      ></button>
    </header>

    <p class="step">
      <app-icon name="approvals" [size]="18" />
      <span class="step-label">{{ 'workflow.task.step' | transloco }}:</span>
      <strong>{{ task().step }}</strong>
      <span class="state">({{ 'workflow.task.pending' | transloco }})</span>
    </p>

    <dl class="dates">
      <div>
        <dt>{{ 'workflow.task.created' | transloco }}</dt>
        <dd class="u-numeric u-ltr">{{ task().createdOn }}</dd>
      </div>
      @if (task().dueOn) {
        <div>
          <dt>{{ 'workflow.task.due' | transloco }}</dt>
          <dd class="u-numeric u-ltr">{{ task().dueOn }}</dd>
        </div>
      }
    </dl>

    <app-workflow-action-bar
      class="actions"
      [actions]="task().actions"
      [busy]="busy()"
      (triggered)="triggered.emit($event)"
    />
  `,
  styleUrl: './workflow-task-card.scss',
})
export class WorkflowTaskCard {
  readonly task = input.required<WorkflowTaskView>();
  readonly busy = input(false, { transform: booleanAttribute });
  readonly viewed = output();
  readonly triggered = output<WorkflowAction>();
}
