import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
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
import { DateInput } from '@shared/ui/forms/date-input/date-input';
import { NumberInput } from '@shared/ui/forms/number-input/number-input';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { TextArea } from '@shared/ui/forms/text-area/text-area';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { ProcurementGateway } from '../../application/procurement-gateway';
import { DemandGroup, endOfDayUtc, ProcurementPolicy, today } from '../../domain/procurement.model';
import { FailureMessage, toFailureMessage } from '../failure-message';

export interface DirectOrderDialogData {
  readonly groups: readonly DemandGroup[];
  readonly policy: ProcurementPolicy | null;
}

const DEFAULT_TAX = 15;

@Component({
  selector: 'app-direct-order-dialog',
  imports: [
    Alert,
    Button,
    DateInput,
    DialogShell,
    FormField,
    FormRoot,
    NumberInput,
    Quantity,
    Select,
    TextArea,
    TranslocoPipe,
  ],
  templateUrl: './direct-order-dialog.html',
  styleUrl: '../styles/form-dialog.scss',
})
export class DirectOrderDialog {
  protected readonly data = inject<DirectOrderDialogData>(DIALOG_DATA);
  private readonly gateway = inject(ProcurementGateway);
  protected readonly ref = inject<DialogRef<string>>(DialogRef);

  protected readonly formId = uniqueId('direct-order-form');
  protected readonly today = today();
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);
  protected readonly suppliers = rxResource({ stream: () => this.gateway.suppliers() });
  protected readonly supplierOptions = computed<readonly Option<string>[]>(() =>
    this.suppliers.hasValue()
      ? this.suppliers.value().map((item) => ({ value: item.id, label: item.legalName }))
      : [],
  );

  private readonly model = signal({
    supplierId: null as string | null,
    requiredBy: '',
    justification: '',
    lines: this.data.groups.map((group) => ({
      unitPrice: group.estimatedUnitPrice,
      taxRate: DEFAULT_TAX as number | null,
    })),
  });

  protected readonly total = computed(() =>
    this.model().lines.reduce(
      (sum, line, index) =>
        sum +
        this.data.groups[index].quantity * (line.unitPrice ?? 0) * (1 + (line.taxRate ?? 0) / 100),
      0,
    ),
  );
  protected readonly overLimit = computed(
    () => this.data.policy !== null && this.total() >= this.data.policy.directPurchaseBelow,
  );

  protected readonly form = form(
    this.model,
    (path) => {
      required(path.supplierId);
      required(path.requiredBy);
      required(path.justification);
      applyEach(path.lines, (line) => {
        required(line.unitPrice);
        required(line.taxRate);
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
            const requiredByUtc = endOfDayUtc(value.requiredBy);
            const id = await firstValueFrom(
              this.gateway.createOrder({
                supplierId: value.supplierId ?? '',
                currencyCode: this.data.policy?.currencyCode ?? 'SAR',
                directPurchaseJustification: value.justification,
                lines: this.data.groups.map((group, index) => ({
                  productId: group.productId,
                  quantity: group.quantity,
                  uomId: group.uomId,
                  unitPrice: value.lines[index].unitPrice ?? 0,
                  taxRate: value.lines[index].taxRate ?? 0,
                  requiredByUtc,
                  allocations: group.allocations,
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
