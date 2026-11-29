import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { A11yModule } from '@angular/cdk/a11y';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell';

@Component({
  selector: 'app-idle-warning-dialog',
  imports: [A11yModule, Button, DialogShell, TranslocoPipe],
  template: `
    <app-dialog-shell
      [heading]="'ui.idle.title' | transloco"
      icon="clock"
      tone="warning"
      [closable]="false"
    >
      <p>{{ 'ui.idle.message' | transloco: { seconds: seconds() } }}</p>
      <ng-container dialogActions>
        <button appButton type="button" (click)="ref.close(true)">
          {{ 'ui.idle.logout' | transloco }}
        </button>
        <button
          appButton
          type="button"
          variant="primary"
          cdkFocusInitial
          (click)="ref.close(false)"
        >
          {{ 'ui.idle.stay' | transloco }}
        </button>
      </ng-container>
    </app-dialog-shell>
  `,
})
export class IdleWarningDialog {
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  private readonly deadline = inject<number>(DIALOG_DATA);
  protected readonly seconds = signal(this.remaining());

  constructor() {
    const interval = setInterval(() => this.seconds.set(this.remaining()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(interval));
  }

  private remaining(): number {
    return Math.max(0, Math.ceil((this.deadline - Date.now()) / 1000));
  }
}
