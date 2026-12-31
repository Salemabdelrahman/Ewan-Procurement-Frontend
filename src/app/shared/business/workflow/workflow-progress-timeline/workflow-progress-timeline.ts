import { Component, computed, inject, input } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Icon } from '@shared/ui/icon/icon';
import { EmptyState } from '@shared/ui/state/empty-state/empty-state';
import { currentStepIndex, WorkflowStepProgress } from '../workflow-progress.model';

/**
 * Every step of a request, in order: done, current, waiting, rejected or skipped.
 * Parallel steps list each assignee with the number of completed tasks.
 */
@Component({
  selector: 'app-workflow-progress-timeline',
  imports: [EmptyState, Icon, TranslocoPipe],
  templateUrl: './workflow-progress-timeline.html',
  styleUrl: './workflow-progress-timeline.scss',
})
export class WorkflowProgressTimeline {
  readonly steps = input.required<readonly WorkflowStepProgress[]>();

  private readonly language = inject(TranslocoService).activeLang;
  protected readonly items = computed(() => {
    this.language();
    const steps = this.steps();
    const current = currentStepIndex(steps);
    return steps.map((step, index) => {
      const done = step.tasks.filter((task) => task.state === 'completed').length;
      return {
        ...step,
        order: index + 1,
        isCurrent: index === current,
        date: step.actedAt ? formatDateTime(step.actedAt) : '',
        doneTasks: done,
        openTasks: step.tasks.length - done,
        tasks: step.tasks.map((task) => ({
          ...task,
          date: task.actedAt ? formatDateTime(task.actedAt).slice(0, 10) : '',
        })),
      };
    });
  });
}

/** `2026-10-25 17:12` in local time, the format of the other Ewan systems. */
function formatDateTime(iso: string): string {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}
