import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { firstValueFrom } from 'rxjs';
import { CustodyGateway } from '../../application/custody-gateway';
import { Asset } from '../../domain/custody.model';
import { EmployeePicker } from '../employee-picker/employee-picker';
import { FailureMessage, toFailureMessage } from '../failure-message';

export interface TransferDialogData {
  readonly asset: Asset;
}

@Component({
  selector: 'app-transfer-dialog',
  imports: [Alert, Button, DialogShell, EmployeePicker, TranslocoPipe],
  templateUrl: './transfer-dialog.html',
  styleUrl: '../styles/form-dialog.scss',
})
export class TransferDialog {
  protected readonly asset = inject<TransferDialogData>(DIALOG_DATA).asset;
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  private readonly gateway = inject(CustodyGateway);
  protected readonly custodianId = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected async save(): Promise<void> {
    const custodianId = this.custodianId();
    if (!custodianId) {
      this.failure.set({ text: undefined, key: 'custody.advances.chooseEmployee' });
      return;
    }
    this.saving.set(true);
    this.failure.set(null);
    try {
      await firstValueFrom(this.gateway.transferAsset(this.asset.id, custodianId));
      this.ref.close(true);
    } catch (error) {
      this.failure.set(toFailureMessage(mapHttpError(error)));
    } finally {
      this.saving.set(false);
    }
  }
}
