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
import { uniqueId, uuid } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { InventoryGateway } from '../../../application/inventory-gateway';
import { ReturnableLine } from '../../../domain/inventory-operations.model';
import { FailureMessage, toFailureMessage } from '../../failure-message';

export interface ReturnDialogData {
  readonly line: ReturnableLine;
}

@Component({
  selector: 'app-return-dialog',
  imports: [Alert, Button, DialogShell, FormField, FormRoot, NumberInput, TextArea, TranslocoPipe],
  templateUrl: './return-dialog.html',
  styleUrl: '../../styles/form-dialog.scss',
})
export class ReturnDialog {
  protected readonly line = inject<ReturnDialogData>(DIALOG_DATA).line;
  private readonly gateway = inject(InventoryGateway);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  private readonly operationKey = uuid();

  protected readonly formId = uniqueId('return-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected readonly form = form(
    signal({ quantity: null as number | null, reason: '' }),
    (path) => {
      required(path.quantity);
      required(path.reason);
      max(path.quantity, this.line.returnable);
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
              this.gateway.requestReturn({
                issueLineId: this.line.issueLineId,
                quantity: field.quantity().value() ?? 0,
                reason: field.reason().value(),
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
