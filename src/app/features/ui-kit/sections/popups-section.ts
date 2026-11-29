import { Component, inject, signal } from '@angular/core';
import { DialogRef } from '@angular/cdk/dialog';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { DialogShell } from '@shared/ui/dialog/dialog-shell';
import { Menu, MenuItem, MenuTrigger } from '@shared/ui/menu/menu';
import { ToastService } from '@shared/ui/toast/toast-service';
import { Tooltip } from '@shared/ui/tooltip/tooltip';

@Component({
  selector: 'app-sample-dialog',
  imports: [Button, DialogShell],
  template: `
    <app-dialog-shell heading="Sample">
      <p>Focus stays inside, Esc closes, and focus returns to the button that opened it.</p>
      <ng-container dialogActions>
        <button appButton type="button" variant="primary" (click)="ref.close()">OK</button>
      </ng-container>
    </app-dialog-shell>
  `,
})
export class SampleDialog {
  protected readonly ref = inject(DialogRef);
}

@Component({
  selector: 'app-popups-section',
  imports: [Button, Card, Menu, MenuTrigger, Tooltip],
  template: `
    <app-card heading="Dialogs">
      <div class="row">
        <button appButton type="button" (click)="openDialog()">Dialog</button>
        <button appButton type="button" (click)="openDrawer()">Drawer</button>
        <button appButton type="button" (click)="confirm('brand')">Confirm</button>
        <button appButton type="button" variant="danger" (click)="confirm('danger')">
          Danger confirm
        </button>
        <button appButton type="button" (click)="reason()">Reason</button>
        <button appButton type="button" (click)="conflict()">Conflict</button>
      </div>
      <p>Result: {{ result() }}</p>
    </app-card>

    <app-card heading="Toasts">
      <div class="row">
        <button appButton type="button" (click)="toasts.success('status.Approved')">Success</button>
        <button appButton type="button" (click)="toasts.info('status.Sent')">Info</button>
        <button appButton type="button" (click)="toasts.warning('errors.sessionExpired')">
          Warning
        </button>
        <button appButton type="button" (click)="toasts.error('errors.codes.INSUFFICIENT_STOCK')">
          Error
        </button>
      </div>
    </app-card>

    <app-card heading="Menu and tooltip">
      <div class="row">
        <button appButton type="button" icon="more" [cdkMenuTriggerFor]="menu.template()">
          Menu
        </button>
        <app-menu #menu [items]="items" (selected)="result.set($event)" />
        <button appButton type="button" appTooltip="Shown on hover and on keyboard focus">
          Tooltip
        </button>
      </div>
    </app-card>
  `,
  styleUrl: './section.scss',
})
export class PopupsSection {
  protected readonly toasts = inject(ToastService);
  protected readonly result = signal('-');
  protected readonly items: readonly MenuItem[] = [
    { id: 'edit', label: 'Edit', icon: 'edit' },
    { id: 'locked', label: 'Disabled', icon: 'lock', disabled: true },
    { id: 'delete', label: 'Delete', icon: 'delete', danger: true },
  ];
  private readonly dialogs = inject(DialogService);

  protected openDialog(): void {
    this.dialogs.open(SampleDialog);
  }

  protected openDrawer(): void {
    this.dialogs.drawer(SampleDialog);
  }

  protected async confirm(tone: 'brand' | 'danger'): Promise<void> {
    const confirmed = await this.dialogs.confirm({
      titleKey: 'ui.unsaved.title',
      messageKey: 'ui.unsaved.message',
      tone,
    });
    this.result.set(String(confirmed));
  }

  protected async reason(): Promise<void> {
    const reason = await this.dialogs.askReason({
      titleKey: 'workflow.dialog.reject',
      confirmKey: 'workflow.reject',
      tone: 'danger',
    });
    this.result.set(reason ?? 'cancelled');
  }

  protected async conflict(): Promise<void> {
    this.result.set(await this.dialogs.resolveConflict());
  }
}
