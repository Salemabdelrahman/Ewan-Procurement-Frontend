import { Component, computed, inject, input } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Icon } from '@shared/ui/icon/icon';
import { IconName } from '@shared/ui/icon/icon-registry';
import { EmptyState } from '@shared/ui/state/empty-state/empty-state';
import { WorkflowActionKind, WorkflowHistoryEntry } from '../workflow.model';

type StepTone = 'done' | 'rejected' | 'returned' | 'neutral';

const TONE: Readonly<Record<WorkflowActionKind, StepTone>> = {
  submit: 'done',
  approve: 'done',
  resubmit: 'done',
  delegate: 'done',
  escalate: 'returned',
  return: 'returned',
  reject: 'rejected',
  cancel: 'neutral',
};

const MARKER: Readonly<Record<StepTone, IconName | null>> = {
  done: 'check',
  rejected: 'close',
  returned: 'return',
  neutral: null,
};

/** Workflow history of a document, oldest first: one card per step on a vertical line. */
@Component({
  selector: 'app-workflow-timeline',
  imports: [EmptyState, Icon, TranslocoPipe],
  templateUrl: './workflow-timeline.html',
  styleUrl: './workflow-timeline.scss',
})
export class WorkflowTimeline {
  readonly entries = input.required<readonly WorkflowHistoryEntry[]>();

  // Kept to re-run the labels when the language changes.
  private readonly language = inject(TranslocoService).activeLang;
  protected readonly items = computed(() => {
    this.language();
    return this.entries().map((entry) => {
      // A configured action without a known kind is still a completed step.
      const tone = entry.kind ? TONE[entry.kind] : 'done';
      return {
        ...entry,
        tone,
        marker: MARKER[tone],
        actionKey: `workflow.history.${entry.kind ?? 'unknown'}`,
        date: formatDateTime(entry.occurredAt),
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
