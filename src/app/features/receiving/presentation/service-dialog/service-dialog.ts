import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, max, required, validate } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { NumberInput } from '@shared/ui/forms/number-input/number-input';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { ReceivingGateway } from '../../application/receiving-gateway';
import { ServiceLine } from '../../domain/receiving.model';
import { FailureMessage, toFailureMessage } from '../failure-message';

export interface ServiceDialogData {
  readonly line: ServiceLine;
}

@Component({
  selector: 'app-service-dialog',
  imports: [Alert, Button, DialogShell, FormField, FormRoot, NumberInput, TranslocoPipe],
  templateUrl: './service-dialog.html',
  styleUrl: '../styles/form-dialog.scss',
})
export class ServiceDialog {
  protected readonly line = inject<ServiceDialogData>(DIALOG_DATA).line;
  private readonly gateway = inject(ReceivingGateway);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);

  protected readonly formId = uniqueId('service-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected readonly form = form(
    signal({ amount: this.line.remainingAmount as number | null }),
    (path) => {
      required(path.amount);
      max(path.amount, this.line.remainingAmount);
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
              this.gateway.acceptService(
                this.line.purchaseOrderLineId,
                field().value().amount ?? 0,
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
