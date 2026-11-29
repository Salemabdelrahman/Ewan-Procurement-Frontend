import { DIALOG_DATA } from '@angular/cdk/dialog';
import { Component, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { DialogShell } from '@shared/ui/dialog/dialog-shell';
import { Spinner } from '@shared/ui/spinner/spinner';
import { ErrorState } from '@shared/ui/state/error-state';
import { Observable } from 'rxjs';
import { WorkflowHistoryEntry } from './workflow.model';
import { WorkflowTimeline } from './workflow-timeline';

export interface WorkflowHistoryData {
  /** Document number shown in the title. */
  readonly code: string;
  readonly load: () => Observable<readonly WorkflowHistoryEntry[]>;
}

/** Decisions and comments of one document. Loads when it opens. */
@Component({
  selector: 'app-workflow-history-dialog',
  imports: [DialogShell, ErrorState, Spinner, TranslocoPipe, WorkflowTimeline],
  template: `
    <app-dialog-shell
      icon="comment"
      [heading]="'workflow.historyTitle' | transloco: { code: data.code }"
    >
      @if (history.isLoading()) {
        <div class="center"><app-spinner [size]="32" /></div>
      } @else if (history.error()) {
        <app-error-state (retry)="history.reload()" />
      } @else {
        <app-workflow-timeline [entries]="history.value() ?? []" />
      }
    </app-dialog-shell>
  `,
  styles: `
    .center {
      display: grid;
      min-height: 10rem;
      place-items: center;
      color: var(--color-primary);
    }
  `,
})
export class WorkflowHistoryDialog {
  protected readonly data = inject<WorkflowHistoryData>(DIALOG_DATA);
  protected readonly history = rxResource({ stream: () => this.data.load() });
}
