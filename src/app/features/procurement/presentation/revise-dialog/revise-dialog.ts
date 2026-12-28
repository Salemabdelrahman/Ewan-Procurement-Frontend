import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import {
  applyEach,
  disabled,
  form,
  FormField,
  FormRoot,
  max,
  min,
  required,
  validate,
} from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Quantity } from '@shared/business/amounts/quantity/quantity';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { DateInput } from '@shared/ui/forms/date-input/date-input';
import { NumberInput } from '@shared/ui/forms/number-input/number-input';
import { TextArea } from '@shared/ui/forms/text-area/text-area';
import { formatDate } from '@shared/utils/format-date';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { ProcurementGateway } from '../../application/procurement-gateway';
import { asUtc, endOfDayUtc, OrderDetails, today } from '../../domain/procurement.model';
import { FailureMessage, toFailureMessage } from '../failure-message';

export interface ReviseDialogData {
  readonly order: OrderDetails;
}

@Component({
  selector: 'app-revise-dialog',
  imports: [
    Alert,
    Button,
    DateInput,
    DialogShell,
    FormField,
    FormRoot,
    NumberInput,
    Quantity,
    TextArea,
    TranslocoPipe,
  ],
  templateUrl: './revise-dialog.html',
  styleUrl: '../styles/form-dialog.scss',
})
export class ReviseDialog {
  protected readonly order = inject<ReviseDialogData>(DIALOG_DATA).order;
  private readonly gateway = inject(ProcurementGateway);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);

  protected readonly fromRfq = this.order.sourceRfqId !== null;
  protected readonly formId = uniqueId('revise-form');
  protected readonly today = today();
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected readonly form = form(
    signal({
      reason: '',
      lines: this.order.lines.map((line) => ({
        unitPrice: line.unitPrice as number | null,
        taxRate: line.taxRate as number | null,
        requiredBy: formatDate(asUtc(line.requiredByUtc)),
      })),
    }),
    (path) => {
      required(path.reason);
      applyEach(path.lines, (line) => {
        disabled(line.unitPrice, () => this.fromRfq);
        disabled(line.taxRate, () => this.fromRfq);
        required(line.unitPrice);
        required(line.taxRate);
        required(line.requiredBy);
        min(line.taxRate, 0);
        max(line.taxRate, 100);
        validate(line.unitPrice, ({ value }) => {
          const price = value();
          return price !== null && price <= 0 ? { kind: 'required' } : undefined;
        });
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
              this.gateway.reviseOrder(
                this.order.id,
                this.order.revisionNumber,
                value.reason,
                this.order.lines.map((line, index) => ({
                  productId: line.productId,
                  quantity: line.orderedQuantity,
                  uomId: line.uomId,
                  unitPrice: value.lines[index].unitPrice ?? 0,
                  taxRate: value.lines[index].taxRate ?? 0,
                  requiredByUtc: endOfDayUtc(value.lines[index].requiredBy),
                  allocations: line.allocations.map((item) => ({
                    demandLineId: item.demandLineId,
                    requisitionLineId: item.requisitionLineId,
                    quantity: item.quantity,
                  })),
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
