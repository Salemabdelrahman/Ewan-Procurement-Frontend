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
import { FinanceGateway } from '../../application/finance-gateway';
import { InvoiceDetails, money } from '../../domain/finance.model';
import { FailureMessage, toFailureMessage } from '../failure-message';

export interface PaymentDialogData {
  readonly invoice: InvoiceDetails;
}

@Component({
  selector: 'app-payment-dialog',
  imports: [Alert, Button, DialogShell, FormField, FormRoot, NumberInput, TranslocoPipe],
  templateUrl: './payment-dialog.html',
  styleUrl: '../styles/form-dialog.scss',
})
export class PaymentDialog {
  protected readonly invoice = inject<PaymentDialogData>(DIALOG_DATA).invoice;
  private readonly gateway = inject(FinanceGateway);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  private readonly operationKey = uuid();

  protected readonly amount = money;
  protected readonly formId = uniqueId('payment-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected readonly form = form(
    signal({ amount: this.invoice.availableToPay as number | null }),
    (path) => {
      required(path.amount);
      max(path.amount, this.invoice.availableToPay);
      validate(path.amount, ({ value }) => {
        const amount = value();
        return amount !== null && amount <= 0 ? { kind: 'required' } : undefined;
      });
    },
    {
      submission: {
        action: async (field) => {
          this.saving.set(true);
          this.failure.set(null);
          try {
            await firstValueFrom(
              this.gateway.requestPayment(
                this.invoice.id,
                field().value().amount ?? 0,
                this.operationKey,
              ),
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
