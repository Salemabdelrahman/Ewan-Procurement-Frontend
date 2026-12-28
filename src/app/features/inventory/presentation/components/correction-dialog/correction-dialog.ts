import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, max, required, validate } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { NumberInput } from '@shared/ui/forms/number-input/number-input';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { TextArea } from '@shared/ui/forms/text-area/text-area';
import { lastResult } from '@shared/utils/last-result';
import { uniqueId, uuid } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { InventoryGateway } from '../../../application/inventory-gateway';
import { StockBalance } from '../../../domain/inventory.model';
import { ADJUSTMENT_REASONS, AdjustmentReason } from '../../../domain/inventory-operations.model';
import { FailureMessage, toFailureMessage } from '../../failure-message';

export interface CorrectionDialogData {
  readonly balance: StockBalance;
  readonly mode: 'adjustment' | 'count';
}

type Direction = 'decrease' | 'increase';

interface CorrectionModel {
  direction: Direction;
  quantity: number | null;
  reasonCode: AdjustmentReason | null;
  reason: string;
}

@Component({
  selector: 'app-correction-dialog',
  imports: [
    Alert,
    Button,
    DialogShell,
    FormField,
    FormRoot,
    NumberInput,
    Select,
    TextArea,
    TranslocoPipe,
  ],
  templateUrl: './correction-dialog.html',
  styleUrl: '../../styles/form-dialog.scss',
})
export class CorrectionDialog {
  private readonly data = inject<CorrectionDialogData>(DIALOG_DATA);
  private readonly gateway = inject(InventoryGateway);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  private readonly operationKey = uuid();

  protected readonly balance = this.data.balance;
  protected readonly counting = this.data.mode === 'count';
  protected readonly formId = uniqueId('correction-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected readonly directionOptions = lastResult(
    (labels: Readonly<Record<Direction, string>>): readonly Option<Direction>[] =>
      (['decrease', 'increase'] as const).map((value) => ({ value, label: labels[value] })),
  );
  protected readonly reasonOptions = lastResult(
    (labels: Readonly<Record<AdjustmentReason, string>>): readonly Option<AdjustmentReason>[] =>
      ADJUSTMENT_REASONS.map((value) => ({ value, label: labels[value] })),
  );

  protected readonly form = form(
    signal<CorrectionModel>({
      direction: 'decrease',
      quantity: null,
      reasonCode: 'DAMAGE',
      reason: '',
    }),
    (path) => {
      required(path.direction);
      required(path.quantity);
      required(path.reasonCode);
      required(path.reason);
      max(path.quantity, ({ valueOf }) =>
        !this.counting && valueOf(path.direction) === 'decrease'
          ? this.balance.available
          : undefined,
      );
      validate(path.quantity, ({ value }) => {
        const quantity = value();
        const invalid = quantity !== null && (quantity < 0 || (!this.counting && quantity === 0));
        return invalid ? { kind: 'required' } : undefined;
      });
    },
    {
      submission: {
        action: async (field) => {
          this.saving.set(true);
          this.failure.set(null);
          try {
            const quantity = field.quantity().value() ?? 0;
            const reason = field.reason().value();
            await firstValueFrom(
              this.counting
                ? this.gateway.recordCount({
                    balanceId: this.balance.id,
                    counted: quantity,
                    reason,
                    operationKey: this.operationKey,
                  })
                : this.gateway.requestAdjustment({
                    balanceId: this.balance.id,
                    delta: field.direction().value() === 'decrease' ? -quantity : quantity,
                    reasonCode: field.reasonCode().value() ?? 'CORRECTION',
                    reason,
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
