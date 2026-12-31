import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, max, required, validate } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { NumberInput } from '@shared/ui/forms/number-input/number-input';
import { uniqueId, uuid } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { InventoryGateway } from '../../../application/inventory-gateway';
import { StockBalance } from '../../../domain/inventory.model';
import { FailureMessage, toFailureMessage } from '../../failure-message';

export interface ReserveDialogData {
  readonly balance: StockBalance;
}

@Component({
  selector: 'app-reserve-dialog',
  imports: [Alert, Button, DialogShell, FormField, FormRoot, NumberInput, TranslocoPipe],
  templateUrl: './reserve-dialog.html',
  styleUrl: '../../styles/form-dialog.scss',
})
export class ReserveDialog {
  protected readonly balance = inject<ReserveDialogData>(DIALOG_DATA).balance;
  private readonly gateway = inject(InventoryGateway);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  private readonly operationKey = uuid();
  private readonly sourceId = uuid();

  protected readonly formId = uniqueId('reserve-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected readonly form = form(
    signal({ quantity: null as number | null }),
    (path) => {
      required(path.quantity);
      max(path.quantity, this.balance.available);
      validate(path.quantity, ({ value }) => {
        const quantity = value();
        return quantity !== null && quantity <= 0 ? { kind: 'required' } : undefined;
      });
    },
    {
      submission: {
        action: async (field) => {
          this.saving.set(true);
          this.failure.set(null);
          try {
            await firstValueFrom(
              this.gateway.reserve({
                productId: this.balance.productId,
                warehouseId: this.balance.warehouseId,
                balanceId: this.balance.id,
                quantity: field.quantity().value() ?? 0,
                operationKey: this.operationKey,
                sourceId: this.sourceId,
              }),
            );
            this.ref.close(true);
          } catch (error) {
            this.failure.set(toFailureMessage(mapHttpError(error)));
          } finally {
            this.saving.set(false);
          }
          return undefined;
        },
      },
    },
  );
}
