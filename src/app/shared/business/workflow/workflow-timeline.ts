import { Component, computed, inject, input } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Icon } from '@shared/ui/icon/icon';
import { IconName } from '@shared/ui/icon/icon-registry';
import { EmptyState } from '@shared/ui/state/empty-state';
import { WorkflowActionKind, WorkflowHistoryEntry } from './workflow.model';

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
  template: `
    @if (items().length) {
      <ol>
        @for (item of items(); track item.id) {
          <li [class]="item.tone">
            <span class="marker">
              @if (item.marker; as icon) {
                <app-icon [name]="icon" [size]="20" />
              } @else {
                <span class="u-numeric">{{ $index + 1 }}</span>
              }
            </span>
            <article class="card">
              <header class="card-head">
                <h3 class="title">{{ item.stage }}</h3>
                <span class="pill">{{ item.actionLabel || (item.actionKey | transloco) }}</span>
              </header>
              <p class="meta">
                <app-icon name="user" [size]="15" />
                {{ item.actor }}
                @if (item.onBehalfOf) {
                  <span class="behalf">
                    ({{ 'workflow.onBehalfOf' | transloco: { name: item.onBehalfOf } }})
                  </span>
                }
              </p>
              <p class="meta">
                <app-icon name="calendar" [size]="15" />
                <time class="u-numeric u-ltr" [attr.datetime]="item.occurredAt">{{
                  item.date
                }}</time>
              </p>
              @if (item.comment) {
                <p class="comment">{{ item.comment }}</p>
              }
            </article>
          </li>
        }
      </ol>
    } @else {
      <app-empty-state icon="clock" [heading]="'workflow.empty' | transloco" />
    }
  `,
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
