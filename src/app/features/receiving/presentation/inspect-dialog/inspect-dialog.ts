import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import {
  applyEach,
  form,
  FormField,
  FormRoot,
  min,
  required,
  validate,
} from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { NumberInput } from '@shared/ui/forms/number-input/number-input';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { ReceivingGateway } from '../../application/receiving-gateway';
import { ReceiptDetails, roundQuantity } from '../../domain/receiving.model';
import { FailureMessage, toFailureMessage } from '../failure-message';

export interface InspectDialogData {
  readonly receipt: ReceiptDetails;
}

@Component({
  selector: 'app-inspect-dialog',
  imports: [Alert, Button, DialogShell, FormField, FormRoot, NumberInput, TextInput, TranslocoPipe],
  templateUrl: './inspect-dialog.html',
  styleUrl: '../styles/form-dialog.scss',
})
export class InspectDialog {
  protected readonly receipt = inject<InspectDialogData>(DIALOG_DATA).receipt;
  private readonly gateway = inject(ReceivingGateway);
  private readonly transloco = inject(TranslocoService);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);

  protected readonly formId = uniqueId('inspect-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected readonly model = signal({
    lines: this.receipt.lines.map((line) => ({
      accepted: line.receivedQuantity as number | null,
      rejected: 0 as number | null,
      held: 0 as number | null,
      reason: '',
    })),
  });

  protected readonly form = form(
    this.model,
    (path) => {
      applyEach(path.lines, (line) => {
        required(line.accepted);
        required(line.rejected);
        required(line.held);
        min(line.accepted, 0);
        min(line.rejected, 0);
        min(line.held, 0);
        validate(line.accepted, ({ value, valueOf, pathKeys }) => {
          const item = this.receipt.lines[Number(pathKeys().at(-2))];
          const total = (value() ?? 0) + (valueOf(line.rejected) ?? 0) + (valueOf(line.held) ?? 0);
          return roundQuantity(total) === item.receivedQuantity
            ? undefined
            : { kind: 'custom', message: this.transloco.translate('receiving.inspect.total') };
        });
        validate(line.reason, ({ value, valueOf }) =>
          (valueOf(line.rejected) ?? 0) + (valueOf(line.held) ?? 0) > 0 && !value().trim()
            ? { kind: 'required' }
            : undefined,
        );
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
              this.gateway.inspect(
                this.receipt.id,
                this.receipt.lines.map((line, index) => ({
                  lineId: line.id,
                  acceptedQuantity: value.lines[index].accepted ?? 0,
                  rejectedQuantity: value.lines[index].rejected ?? 0,
                  heldQuantity: value.lines[index].held ?? 0,
                  defectReason: value.lines[index].reason.trim() || null,
                })),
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
