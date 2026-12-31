import { Component, inject, signal } from '@angular/core';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { Menu, MenuItem, MenuTrigger } from '@shared/ui/menu/menu';
import { SampleDialog } from '../sample-dialog/sample-dialog';
import { ToastService } from '@shared/ui/toast/toast-service';
import { Tooltip } from '@shared/ui/tooltip/tooltip';

@Component({
  selector: 'app-popups-section',
  imports: [Button, Card, Menu, MenuTrigger, Tooltip],
  templateUrl: './popups-section.html',
  styleUrl: '../styles/section.scss',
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
