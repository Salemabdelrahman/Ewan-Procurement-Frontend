import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, max, required, validate } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { NumberInput } from '@shared/ui/forms/number-input/number-input';
import { TextArea } from '@shared/ui/forms/text-area/text-area';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
import { uniqueId, uuid } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { FinanceGateway } from '../../application/finance-gateway';
import { InvoiceDetails } from '../../domain/finance.model';
import { FailureMessage, toFailureMessage } from '../failure-message';

export interface CreditDialogData {
  readonly invoice: InvoiceDetails;
}

@Component({
  selector: 'app-credit-dialog',
  imports: [
    Alert,
    Button,
    DialogShell,
    FormField,
    FormRoot,
    NumberInput,
    TextArea,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './credit-dialog.html',
  styleUrl: '../styles/form-dialog.scss',
})
export class CreditDialog {
  private readonly invoice = inject<CreditDialogData>(DIALOG_DATA).invoice;
  private readonly gateway = inject(FinanceGateway);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  private readonly operationKey = uuid();

  protected readonly formId = uniqueId('credit-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected readonly form = form(
    signal({ number: '', amount: null as number | null, reason: '' }),
    (path) => {
      required(path.number);
      required(path.amount);
      required(path.reason);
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
            const value = field().value();
            await firstValueFrom(
              this.gateway.requestCredit(
                this.invoice.id,
                value.number.trim(),
                value.amount ?? 0,
                value.reason.trim(),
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
