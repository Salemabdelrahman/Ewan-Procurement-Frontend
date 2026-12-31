import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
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
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { DateInput } from '@shared/ui/forms/date-input/date-input';
import { NumberInput } from '@shared/ui/forms/number-input/number-input';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { FinanceGateway } from '../../application/finance-gateway';
import { InvoiceableOrder, lineTotal, money, today } from '../../domain/finance.model';
import { FailureMessage, toFailureMessage } from '../failure-message';

export interface InvoiceDialogData {
  readonly orders: readonly InvoiceableOrder[];
}

interface LineEntry {
  quantity: number | null;
  unitPrice: number | null;
  taxRate: number | null;
}

@Component({
  selector: 'app-invoice-dialog',
  imports: [
    Alert,
    Button,
    DateInput,
    DialogShell,
    FormField,
    FormRoot,
    NumberInput,
    Select,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './invoice-dialog.html',
  styleUrl: '../styles/form-dialog.scss',
})
export class InvoiceDialog {
  private readonly data = inject<InvoiceDialogData>(DIALOG_DATA);
  private readonly gateway = inject(FinanceGateway);
  private readonly transloco = inject(TranslocoService);
  protected readonly ref = inject<DialogRef<string>>(DialogRef);

  protected readonly formId = uniqueId('invoice-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);
  protected readonly orderOptions: readonly Option<string>[] = this.data.orders.map((item) => ({
    value: item.id,
    label: `${item.number} — ${item.supplierName}`,
  }));

  private readonly model = signal({
    orderId: (this.data.orders.length === 1 ? this.data.orders[0].id : null) as string | null,
    number: '',
    invoiceDate: today(),
    dueDate: '',
    lines: [] as LineEntry[],
  });

  protected readonly order = computed(() =>
    this.data.orders.find((item) => item.id === this.model().orderId),
  );

  protected readonly total = computed(() => {
    const sum = this.model().lines.reduce(
      (value, line) =>
        value + lineTotal(line.quantity ?? 0, line.unitPrice ?? 0, line.taxRate ?? 0),
      0,
    );
    return money(sum, this.order()?.currencyCode ?? '');
  });

  constructor() {
    effect(() => {
      const selected = this.order();
      untracked(() =>
        this.model.update((value) => ({
          ...value,
          lines: (selected?.lines ?? []).map((line) => ({
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            taxRate: line.taxRate,
          })),
        })),
      );
    });
  }

  protected readonly form = form(
    this.model,
    (path) => {
      required(path.orderId);
      required(path.number);
      required(path.invoiceDate);
      required(path.dueDate);
      validate(path.dueDate, ({ value, valueOf }) =>
        value() && value() < valueOf(path.invoiceDate)
          ? { kind: 'custom', message: this.transloco.translate('finance.invoices.dueBefore') }
          : undefined,
      );
      applyEach(path.lines, (line) => {
        min(line.quantity, 0);
        required(line.unitPrice);
        required(line.taxRate);
        min(line.unitPrice, 0);
        min(line.taxRate, 0);
        max(line.taxRate, 100);
      });
    },
    {
      submission: {
        action: async (field) => {
          const value = field().value();
          const selected = this.order();
          const lines = (selected?.lines ?? [])
            .map((item, index) => ({ item, entry: value.lines[index] }))
            .filter(({ entry }) => (entry?.quantity ?? 0) > 0)
            .map(({ item, entry }) => ({
              purchaseOrderLineId: item.purchaseOrderLineId,
              description: item.productName,
              quantity: entry.quantity ?? 0,
              unitPrice: entry.unitPrice ?? 0,
              taxRate: entry.taxRate ?? 0,
            }));
          if (!selected || lines.length === 0) {
            this.failure.set({ text: undefined, key: 'finance.invoices.noLines' });
            return undefined;
          }
          this.saving.set(true);
          this.failure.set(null);
          try {
            const id = await firstValueFrom(
              this.gateway.registerInvoice({
                supplierId: selected.supplierId,
                supplierInvoiceNumber: value.number.trim(),
                invoiceDateUtc: `${value.invoiceDate}T00:00:00Z`,
                dueDateUtc: `${value.dueDate}T00:00:00Z`,
                currencyCode: selected.currencyCode,
                lines,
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
