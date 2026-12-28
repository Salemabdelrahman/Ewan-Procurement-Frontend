import { DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { form, FormField, FormRoot, required, validate } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { DateInput } from '@shared/ui/forms/date-input/date-input';
import { NumberInput } from '@shared/ui/forms/number-input/number-input';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
import { lastResult } from '@shared/utils/last-result';
import { uniqueId, uuid } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { InventoryGateway } from '../../../application/inventory-gateway';
import {
  CONDITION_KEYS,
  STOCK_CONDITIONS,
  StockConditionId,
  StockConditionKey,
} from '../../../domain/inventory.model';
import { FailureMessage, toFailureMessage } from '../../failure-message';

@Component({
  selector: 'app-opening-balance-dialog',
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
  templateUrl: './opening-balance-dialog.html',
  styleUrl: '../../styles/form-dialog.scss',
})
export class OpeningBalanceDialog {
  private readonly gateway = inject(InventoryGateway);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  private readonly operationKey = uuid();

  protected readonly formId = uniqueId('opening-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected readonly products = rxResource({ stream: () => this.gateway.products() });
  protected readonly warehouses = rxResource({ stream: () => this.gateway.warehouses() });

  private readonly model = signal({
    productId: null as string | null,
    warehouseId: null as string | null,
    locationId: null as string | null,
    condition: 1 as StockConditionId | null,
    quantity: null as number | null,
    lotNumber: '',
    expiresOn: '',
  });

  protected readonly product = computed(() =>
    (this.products.hasValue() ? this.products.value() : []).find(
      (item) => item.id === this.model().productId,
    ),
  );
  protected readonly productOptions = computed((): readonly Option<string>[] =>
    (this.products.hasValue() ? this.products.value() : []).map((product) => ({
      value: product.id,
      label: product.name,
      description: product.code,
    })),
  );
  protected readonly warehouseOptions = computed((): readonly Option<string>[] =>
    (this.warehouses.hasValue() ? this.warehouses.value() : []).map((warehouse) => ({
      value: warehouse.id,
      label: warehouse.name,
      description: warehouse.code,
    })),
  );
  protected readonly locationOptions = computed((): readonly Option<string>[] =>
    (
      (this.warehouses.hasValue() ? this.warehouses.value() : []).find(
        (warehouse) => warehouse.id === this.model().warehouseId,
      )?.locations ?? []
    ).map((location) => ({ value: location.id, label: location.name, description: location.code })),
  );
  protected readonly conditionOptions = lastResult(
    (labels: Readonly<Record<StockConditionKey, string>>): readonly Option<StockConditionId>[] =>
      STOCK_CONDITIONS.map((id) => ({ value: id, label: labels[CONDITION_KEYS[id]] })),
  );

  protected readonly form = form(
    this.model,
    (path) => {
      required(path.productId);
      required(path.warehouseId);
      required(path.locationId);
      required(path.condition);
      required(path.quantity);
      validate(path.quantity, ({ value }) => {
        const quantity = value();
        return quantity !== null && quantity <= 0 ? { kind: 'required' } : undefined;
      });
      required(path.expiresOn, { when: () => this.product()?.tracksExpiry ?? false });
      required(path.lotNumber, { when: () => this.product()?.tracksSerials ?? false });
    },
    {
      submission: {
        action: async (field) => {
          this.saving.set(true);
          this.failure.set(null);
          const value = field().value();
          try {
            await firstValueFrom(
              this.gateway.openBalance({
                productId: value.productId ?? '',
                warehouseId: value.warehouseId ?? '',
                locationId: value.locationId,
                condition: value.condition ?? 1,
                quantity: value.quantity ?? 0,
                lotNumber: value.lotNumber,
                expiresOn: value.expiresOn,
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
