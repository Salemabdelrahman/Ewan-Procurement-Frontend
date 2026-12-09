import { Component, input, model } from '@angular/core';
import { Icon } from '@shared/ui/icon/icon';
import { uniqueId } from '@shared/utils/uuid';

/** Collapsible group of pending tasks of one request type, with the number of tasks. */
@Component({
  selector: 'app-workflow-task-group',
  imports: [Icon],
  templateUrl: './workflow-task-group.html',
  styleUrl: './workflow-task-group.scss',
})
export class WorkflowTaskGroup {
  readonly heading = input.required<string>();
  readonly count = input.required<number>();
  readonly expanded = model(false);

  protected readonly panelId = uniqueId('task-group');
}
