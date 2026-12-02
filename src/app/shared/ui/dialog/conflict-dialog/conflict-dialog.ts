import { DialogRef } from '@angular/cdk/dialog';
import { Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '../../button/button';
import { DialogShell } from '../dialog-shell/dialog-shell';

export type ConflictChoice = 'reload' | 'stay';

/** Shown when the API answers CONCURRENCY_CONFLICT: someone else saved the document first. */
@Component({
  selector: 'app-conflict-dialog',
  imports: [Button, DialogShell, TranslocoPipe],
  templateUrl: './conflict-dialog.html',
})
export class ConflictDialog {
  protected readonly ref = inject<DialogRef<ConflictChoice>>(DialogRef);
}
