import { DIALOG_DATA } from '@angular/cdk/dialog';
import { Component, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { Spinner } from '@shared/ui/spinner/spinner';
import { ErrorState } from '@shared/ui/state/error-state/error-state';
import { Observable } from 'rxjs';
import { WorkflowHistoryEntry } from '../workflow.model';
import { WorkflowTimeline } from '../workflow-timeline/workflow-timeline';

export interface WorkflowHistoryData {
  /** Document number shown in the title. */
  readonly code: string;
  readonly load: () => Observable<readonly WorkflowHistoryEntry[]>;
}

/** Decisions and comments of one document. Loads when it opens. */
@Component({
  selector: 'app-workflow-history-dialog',
  imports: [DialogShell, ErrorState, Spinner, TranslocoPipe, WorkflowTimeline],
  templateUrl: './workflow-history-dialog.html',
  styleUrl: './workflow-history-dialog.scss',
})
export class WorkflowHistoryDialog {
  protected readonly data = inject<WorkflowHistoryData>(DIALOG_DATA);
  protected readonly history = rxResource({ stream: () => this.data.load() });
}
