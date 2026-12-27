import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { applyEach, form, FormField, FormRoot, maxLength, required } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { IconButton } from '@shared/ui/button/icon-button/icon-button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { MultiSelect } from '@shared/ui/forms/multi-select/multi-select';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
import { lastResult } from '@shared/utils/last-result';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { WarehouseGateway } from '../../../application/warehouse-gateway';
import {
  PRODUCT_TYPE_KEYS,
  ProductTypeId,
  ProductTypeKey,
  STORABLE_TYPES,
  Warehouse,
} from '../../../domain/warehouse.model';
import { FailureMessage, toFailureMessage } from '../../failure-message';

export interface WarehouseDialogData {
  readonly warehouse: Warehouse | null;
}

@Component({
  selector: 'app-warehouse-dialog',
  imports: [
    Alert,
    Button,
    DialogShell,
    FormField,
    FormRoot,
    IconButton,
    MultiSelect,
    Select,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './warehouse-dialog.html',
  styleUrl: '../../styles/form-dialog.scss',
})
export class WarehouseDialog {
  protected readonly warehouse = inject<WarehouseDialogData>(DIALOG_DATA).warehouse;
  private readonly gateway = inject(WarehouseGateway);
  protected readonly ref = inject<DialogRef<string>>(DialogRef);

  protected readonly formId = uniqueId('warehouse-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected readonly managers = rxResource({ stream: () => this.gateway.managers() });
  protected readonly managerOptions = computed((): readonly Option<string>[] => {
    const options: Option<string>[] = (this.managers.hasValue() ? this.managers.value() : []).map(
      (manager) => ({ value: manager.id, label: manager.name, description: manager.userName }),
    );
    const current = this.warehouse?.managerId;
    if (current && !options.some((option) => option.value === current)) {
      options.push({ value: current, label: this.warehouse.managerName ?? current });
    }
    return options;
  });

  protected readonly typeOptions = lastResult(
    (labels: Readonly<Record<ProductTypeKey, string>>): readonly Option<ProductTypeId>[] =>
      STORABLE_TYPES.map((type) => ({ value: type, label: labels[PRODUCT_TYPE_KEYS[type]] })),
  );

  private readonly model = signal({
    code: this.warehouse?.code ?? '',
    name: this.warehouse?.name ?? '',
    managerId: this.warehouse?.managerId ?? null,
    productTypes: this.warehouse?.productTypes ?? [],
    locations: this.warehouse ? [] : [{ code: '', name: '' }],
  });

  protected readonly form = form(
    this.model,
    (path) => {
      required(path.code);
      maxLength(path.code, 50);
      required(path.name);
      maxLength(path.name, 200);
      applyEach(path.locations, (location) => {
        required(location.code);
        maxLength(location.code, 50);
        required(location.name);
        maxLength(location.name, 200);
      });
    },
    {
      submission: {
        action: async (field) => {
          this.saving.set(true);
          this.failure.set(null);
          try {
            this.ref.close(await this.save(field().value()));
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

  protected addRow(): void {
    this.model.update((value) => ({
      ...value,
      locations: [...value.locations, { code: '', name: '' }],
    }));
  }

  protected removeRow(index: number): void {
    this.model.update((value) => ({
      ...value,
      locations: value.locations.filter((_, position) => position !== index),
    }));
  }

  private async save(value: ReturnType<typeof this.model>): Promise<string> {
    if (this.warehouse) {
      await firstValueFrom(this.gateway.update(this.warehouse.id, value));
      return this.warehouse.id;
    }
    return firstValueFrom(this.gateway.create(value));
  }
}
