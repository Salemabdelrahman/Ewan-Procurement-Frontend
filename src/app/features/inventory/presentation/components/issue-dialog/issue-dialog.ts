import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { form, FormField, FormRoot, max, required, validate } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { NumberInput } from '@shared/ui/forms/number-input/number-input';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { uniqueId, uuid } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { InventoryGateway } from '../../../application/inventory-gateway';
import { StockReservation } from '../../../domain/inventory.model';
import { FailureMessage, toFailureMessage } from '../../failure-message';

export interface IssueDialogData {
  readonly reservation: StockReservation;
}

@Component({
  selector: 'app-issue-dialog',
  imports: [Alert, Button, DialogShell, FormField, FormRoot, NumberInput, Select, TranslocoPipe],
  templateUrl: './issue-dialog.html',
  styleUrl: '../../styles/form-dialog.scss',
})
export class IssueDialog {
  protected readonly reservation = inject<IssueDialogData>(DIALOG_DATA).reservation;
  private readonly gateway = inject(InventoryGateway);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  private readonly operationKey = uuid();

  protected readonly formId = uniqueId('issue-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected readonly beneficiaries = rxResource({ stream: () => this.gateway.beneficiaries() });
  protected readonly beneficiaryOptions = computed((): readonly Option<string>[] =>
    (this.beneficiaries.hasValue() ? this.beneficiaries.value() : []).map((user) => ({
      value: user.id,
      label: user.name,
      description: user.userName,
    })),
  );

  protected readonly form = form(
    signal({
      beneficiaryId: this.reservation.beneficiaryId,
      quantity: this.reservation.remaining as number | null,
    }),
    (path) => {
      required(path.beneficiaryId);
      required(path.quantity);
      max(path.quantity, this.reservation.remaining);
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
              this.gateway.issue({
                warehouseId: this.reservation.warehouseId,
                reservationId: this.reservation.id,
                beneficiaryId: field.beneficiaryId().value() ?? '',
                quantity: field.quantity().value() ?? 0,
                operationKey: this.operationKey,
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
