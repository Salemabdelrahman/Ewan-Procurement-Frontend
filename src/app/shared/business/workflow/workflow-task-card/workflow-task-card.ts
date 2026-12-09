import { booleanAttribute, Component, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconButton } from '@shared/ui/button/icon-button/icon-button';
import { Icon } from '@shared/ui/icon/icon';
import { WorkflowActionBar } from '../workflow-action-bar/workflow-action-bar';
import { WorkflowAction } from '../workflow.model';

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
  templateUrl: './workflow-task-card.html',
  styleUrl: './workflow-task-card.scss',
})
export class WorkflowTaskCard {
  readonly task = input.required<WorkflowTaskView>();
  readonly busy = input(false, { transform: booleanAttribute });
  readonly viewed = output();
  readonly triggered = output<WorkflowAction>();
}
