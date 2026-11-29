import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { A11yModule } from '@angular/cdk/a11y';
import { Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '../button/button';
import { DialogShell } from './dialog-shell';

export interface ConfirmOptions {
  readonly titleKey: string;
  readonly messageKey: string;
  readonly params?: Record<string, unknown>;
  readonly confirmKey?: string;
  readonly cancelKey?: string;
  /** `danger` is for actions that cannot be undone; it focuses Cancel first. */
  readonly tone?: 'brand' | 'danger' | 'warning';
}

@Component({
  selector: 'app-confirm-dialog',
  imports: [A11yModule, Button, DialogShell, TranslocoPipe],
  template: `
    <app-dialog-shell
      [heading]="data.titleKey | transloco: data.params"
      [icon]="tone === 'brand' ? 'info' : 'warning'"
      [tone]="tone"
    >
      <p>{{ data.messageKey | transloco: data.params }}</p>
      <ng-container dialogActions>
        <button
          appButton
          type="button"
          [attr.cdkFocusInitial]="tone === 'danger' ? '' : null"
          (click)="ref.close(false)"
        >
          {{ data.cancelKey ?? 'common.cancel' | transloco }}
        </button>
        <button
          appButton
          type="button"
          [variant]="tone === 'danger' ? 'danger' : 'primary'"
          [attr.cdkFocusInitial]="tone === 'danger' ? null : ''"
          (click)="ref.close(true)"
        >
          {{ data.confirmKey ?? 'common.confirm' | transloco }}
        </button>
      </ng-container>
    </app-dialog-shell>
  `,
})
export class ConfirmDialog {
  protected readonly data = inject<ConfirmOptions>(DIALOG_DATA);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  protected readonly tone = this.data.tone ?? 'brand';
}
