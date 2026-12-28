import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import {
  applyEach,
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
import { Checkbox } from '@shared/ui/forms/checkbox/checkbox';
import { DateInput } from '@shared/ui/forms/date-input/date-input';
import { NumberInput } from '@shared/ui/forms/number-input/number-input';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { ProcurementGateway } from '../../application/procurement-gateway';
import { endOfDayUtc, RfqDetails, today } from '../../domain/procurement.model';
import { FailureMessage, toFailureMessage } from '../failure-message';

export interface QuotationDialogData {
  readonly rfq: RfqDetails;
}

const DEFAULT_TAX = 15;

@Component({
  selector: 'app-quotation-dialog',
  imports: [
    Alert,
    Button,
    Checkbox,
    DateInput,
    DialogShell,
    FormField,
    FormRoot,
    NumberInput,
    Quantity,
    Select,
    TranslocoPipe,
  ],
  templateUrl: './quotation-dialog.html',
  styleUrl: '../styles/form-dialog.scss',
})
export class QuotationDialog {
  protected readonly rfq = inject<QuotationDialogData>(DIALOG_DATA).rfq;
  private readonly gateway = inject(ProcurementGateway);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);

  protected readonly formId = uniqueId('quotation-form');
  protected readonly today = today();
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);
  protected readonly supplierOptions: readonly Option<string>[] = this.rfq.suppliers
    .filter((item) => !item.hasQuoted)
    .map((item) => ({ value: item.supplierId, label: item.name }));

  protected readonly form = form(
    signal({
      supplierId: null as string | null,
      validUntil: '',
      lines: this.rfq.lines.map(() => ({
        unitPrice: null as number | null,
        taxRate: DEFAULT_TAX as number | null,
        leadTimeDays: null as number | null,
        compliant: true,
      })),
    }),
    (path) => {
      required(path.supplierId);
      required(path.validUntil);
      applyEach(path.lines, (line) => {
        required(line.unitPrice);
        required(line.taxRate);
        required(line.leadTimeDays);
        min(line.taxRate, 0);
        max(line.taxRate, 100);
        min(line.leadTimeDays, 0);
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
              this.gateway.quote(this.rfq.id, {
                supplierId: value.supplierId ?? '',
                validUntilUtc: endOfDayUtc(value.validUntil),
                lines: this.rfq.lines.map((line, index) => ({
                  rfqLineId: line.id,
                  unitPrice: value.lines[index].unitPrice ?? 0,
                  taxRate: value.lines[index].taxRate ?? 0,
                  leadTimeDays: value.lines[index].leadTimeDays ?? 0,
                  isSpecificationCompliant: value.lines[index].compliant,
                })),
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
