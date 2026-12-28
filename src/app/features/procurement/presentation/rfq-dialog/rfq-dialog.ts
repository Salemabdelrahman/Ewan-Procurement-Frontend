import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { form, FormField, FormRoot, required, validate } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Quantity } from '@shared/business/amounts/quantity/quantity';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { DateInput } from '@shared/ui/forms/date-input/date-input';
import { MultiSelect } from '@shared/ui/forms/multi-select/multi-select';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { ProcurementGateway } from '../../application/procurement-gateway';
import { DemandGroup, localToUtc, today } from '../../domain/procurement.model';
import { FailureMessage, toFailureMessage } from '../failure-message';

export interface RfqDialogData {
  readonly groups: readonly DemandGroup[];
  readonly currencyCode: string;
}

const HOURS: readonly Option<number>[] = Array.from({ length: 24 }, (_, hour) => ({
  value: hour,
  label: `${String(hour).padStart(2, '0')}:00`,
}));

@Component({
  selector: 'app-rfq-dialog',
  imports: [
    Alert,
    Button,
    DateInput,
    DialogShell,
    FormField,
    FormRoot,
    MultiSelect,
    Quantity,
    Select,
    TranslocoPipe,
  ],
  templateUrl: './rfq-dialog.html',
  styleUrl: '../styles/form-dialog.scss',
})
export class RfqDialog {
  protected readonly data = inject<RfqDialogData>(DIALOG_DATA);
  private readonly gateway = inject(ProcurementGateway);
  protected readonly ref = inject<DialogRef<string>>(DialogRef);

  protected readonly formId = uniqueId('rfq-form');
  protected readonly hours = HOURS;
  protected readonly today = today();
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);
  protected readonly suppliers = rxResource({ stream: () => this.gateway.suppliers() });
  protected readonly supplierOptions = computed<readonly Option<string>[]>(() =>
    this.suppliers.hasValue()
      ? this.suppliers.value().map((item) => ({ value: item.id, label: item.legalName }))
      : [],
  );

  protected readonly form = form(
    signal({ suppliers: [] as readonly string[], date: '', hour: 12 as number | null }),
    (path) => {
      required(path.date);
      required(path.hour);
      validate(path.suppliers, ({ value }) =>
        value().length === 0 ? { kind: 'required' } : undefined,
      );
      validate(path.date, ({ value, valueOf }) => {
        const hour = valueOf(path.hour);
        return value() && hour !== null && new Date(localToUtc(value(), hour)) <= new Date()
          ? { kind: 'min' }
          : undefined;
      });
    },
    {
      submission: {
        action: async (field) => {
          this.saving.set(true);
          this.failure.set(null);
          try {
            const id = await firstValueFrom(
              this.gateway.createRfq({
                currencyCode: this.data.currencyCode,
                closesAtUtc: localToUtc(field.date().value(), field.hour().value() ?? 0),
                supplierIds: field.suppliers().value(),
                lines: this.data.groups.map((group) => ({
                  productId: group.productId,
                  specification: group.specification,
                  quantity: group.quantity,
                  uomId: group.uomId,
                  demandAllocations: group.allocations,
                })),
              }),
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
