import { DialogRef } from '@angular/cdk/dialog';
import { Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '../button/button';
import { DialogShell } from './dialog-shell';

export type ConflictChoice = 'reload' | 'stay';

/** Shown when the API answers CONCURRENCY_CONFLICT: someone else saved the document first. */
@Component({
  selector: 'app-conflict-dialog',
  imports: [Button, DialogShell, TranslocoPipe],
  template: `
    <app-dialog-shell [heading]="'ui.conflict.title' | transloco" icon="warning" tone="warning">
      <p>{{ 'ui.conflict.message' | transloco }}</p>
      <ng-container dialogActions>
        <button appButton type="button" (click)="ref.close('stay')">
          {{ 'ui.conflict.stay' | transloco }}
        </button>
        <button
          appButton
          type="button"
          variant="primary"
          icon="refresh"
          (click)="ref.close('reload')"
        >
          {{ 'ui.conflict.reload' | transloco }}
        </button>
      </ng-container>
    </app-dialog-shell>
  `,
})
export class ConflictDialog {
  protected readonly ref = inject<DialogRef<ConflictChoice>>(DialogRef);
}
