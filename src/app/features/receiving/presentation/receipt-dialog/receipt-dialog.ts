import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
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
import { TextArea } from '@shared/ui/forms/text-area/text-area';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { ReceivingGateway } from '../../application/receiving-gateway';
import { parseSerials, ReceivableOrder, ReceivingWarehouse } from '../../domain/receiving.model';
import { FailureMessage, toFailureMessage } from '../failure-message';

export interface ReceiptDialogData {
  readonly order: ReceivableOrder;
  readonly warehouses: readonly ReceivingWarehouse[];
}

@Component({
  selector: 'app-receipt-dialog',
  imports: [
    Alert,
    Button,
    DateInput,
    DialogShell,
    FormField,
    FormRoot,
    NumberInput,
    Select,
    TextArea,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './receipt-dialog.html',
  styleUrl: '../styles/form-dialog.scss',
})
export class ReceiptDialog {
  private readonly data = inject<ReceiptDialogData>(DIALOG_DATA);
  private readonly gateway = inject(ReceivingGateway);
  private readonly transloco = inject(TranslocoService);
  protected readonly ref = inject<DialogRef<string>>(DialogRef);

  protected readonly order = this.data.order;
  protected readonly formId = uniqueId('receipt-form');
  protected readonly tomorrow = nextDay();
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);
  protected readonly warehouseOptions: readonly Option<string>[] = this.data.warehouses.map(
    (item) => ({ value: item.id, label: item.name }),
  );

  private readonly model = signal({
    warehouseId: (this.data.warehouses.length === 1 ? this.data.warehouses[0].id : null) as
      string | null,
    lines: this.order.lines.map((line) => ({
      quantity: (line.openQuantity > 0 ? line.openQuantity : null) as number | null,
      locationId: null as string | null,
      lotNumber: '',
      expiry: '',
      serials: '',
    })),
  });

  protected readonly locations = computed<readonly Option<string>[]>(() =>
    (
      this.data.warehouses.find((item) => item.id === this.model().warehouseId)?.locations ?? []
    ).map((item) => ({ value: item.id, label: item.name })),
  );

  protected readonly form = form(
    this.model,
    (path) => {
      required(path.warehouseId);
      applyEach(path.lines, (line) => {
        min(line.quantity, 0);
        max(
          line.quantity,
          ({ pathKeys }) => this.order.lines[Number(pathKeys().at(-2))].openQuantity,
        );
        validate(line.serials, ({ value, valueOf, pathKeys }) => {
          const item = this.order.lines[Number(pathKeys().at(-2))];
          const quantity = valueOf(line.quantity) ?? 0;
          return item.tracksSerials && parseSerials(value()).length !== quantity
            ? { kind: 'custom', message: this.text('receiving.create.serialCount') }
            : undefined;
        });
        validate(line.lotNumber, ({ value, valueOf, pathKeys }) => {
          const item = this.order.lines[Number(pathKeys().at(-2))];
          return item.tracksExpiry && (valueOf(line.quantity) ?? 0) > 0 && !value().trim()
            ? { kind: 'required' }
            : undefined;
        });
        validate(line.expiry, ({ value, valueOf, pathKeys }) => {
          const item = this.order.lines[Number(pathKeys().at(-2))];
          return item.tracksExpiry && (valueOf(line.quantity) ?? 0) > 0 && !value()
            ? { kind: 'required' }
            : undefined;
        });
      });
    },
    {
      submission: {
        action: async (field) => {
          const value = field().value();
          const lines = this.order.lines
            .map((item, index) => ({ item, entry: value.lines[index] }))
            .filter(({ entry }) => (entry.quantity ?? 0) > 0)
            .map(({ item, entry }) => ({
              purchaseOrderLineId: item.purchaseOrderLineId,
              productId: item.productId,
              locationId: entry.locationId,
              receivedQuantity: entry.quantity ?? 0,
              lotNumber: entry.lotNumber.trim() || null,
              expiresAtUtc: item.tracksExpiry ? `${entry.expiry}T23:59:59Z` : null,
              serialNumbers: item.tracksSerials ? parseSerials(entry.serials) : [],
            }));
          if (lines.length === 0) {
            this.failure.set({ text: undefined, key: 'receiving.create.noQuantity' });
            return undefined;
          }
          this.saving.set(true);
          this.failure.set(null);
          try {
            const id = await firstValueFrom(
              this.gateway.createReceipt({
                purchaseOrderId: this.order.id,
                warehouseId: value.warehouseId ?? '',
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

  private text(key: string): string {
    return this.transloco.translate(key);
  }
}

function nextDay(): string {
  const date = new Date(Date.now() + 86_400_000);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
