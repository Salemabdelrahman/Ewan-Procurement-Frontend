import { DIALOG_DATA } from '@angular/cdk/dialog';
import { Component, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { Spinner } from '@shared/ui/spinner/spinner';
import { ErrorState } from '@shared/ui/state/error-state/error-state';
import { Observable } from 'rxjs';
import { WorkflowProgressTimeline } from '../workflow-progress-timeline/workflow-progress-timeline';
import { WorkflowStepProgress } from '../workflow-progress.model';

export interface WorkflowProgressData {
  readonly code: string;
  readonly load: () => Observable<readonly WorkflowStepProgress[]>;
}

/** "Workflow history" of one request: every step and where it stands. */
@Component({
  selector: 'app-workflow-progress-dialog',
  imports: [DialogShell, ErrorState, Spinner, TranslocoPipe, WorkflowProgressTimeline],
  templateUrl: './workflow-progress-dialog.html',
  styleUrl: './workflow-progress-dialog.scss',
})
export class WorkflowProgressDialog {
  protected readonly data = inject<WorkflowProgressData>(DIALOG_DATA);
  protected readonly steps = rxResource({ stream: () => this.data.load() });
}
