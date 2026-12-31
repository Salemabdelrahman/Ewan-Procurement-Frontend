import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { DateInput } from '@shared/ui/forms/date-input/date-input';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { ProcurementGateway } from '../../application/procurement-gateway';
import { endOfDayUtc, today } from '../../domain/procurement.model';
import { FailureMessage, toFailureMessage } from '../failure-message';

export interface OrderDialogData {
  readonly rfqId: string;
}

@Component({
  selector: 'app-order-dialog',
  imports: [Alert, Button, DateInput, DialogShell, FormField, FormRoot, TranslocoPipe],
  templateUrl: './order-dialog.html',
  styleUrl: '../styles/form-dialog.scss',
})
export class OrderDialog {
  private readonly data = inject<OrderDialogData>(DIALOG_DATA);
  private readonly gateway = inject(ProcurementGateway);
  protected readonly ref = inject<DialogRef<string>>(DialogRef);

  protected readonly formId = uniqueId('order-form');
  protected readonly today = today();
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected readonly form = form(
    signal({ requiredBy: '' }),
    (path) => {
      required(path.requiredBy);
    },
    {
      submission: {
        action: async (field) => {
          this.saving.set(true);
          this.failure.set(null);
          try {
            const id = await firstValueFrom(
              this.gateway.orderFromAward(this.data.rfqId, endOfDayUtc(field.requiredBy().value())),
            );
            this.ref.close(id);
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
