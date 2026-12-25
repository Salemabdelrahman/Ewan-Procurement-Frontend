import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, min, required, validate } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { NumberInput } from '@shared/ui/forms/number-input/number-input';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { CatalogGateway } from '../../../application/catalog-gateway';
import { Warehouse, WarehouseLimit } from '../../../domain/catalog.model';
import { FailureMessage, toFailureMessage } from '../../failure-message';

export interface WarehouseLimitDialogData {
  readonly productId: string;
  /** Limits to edit, or null to add a warehouse. */
  readonly limit: WarehouseLimit | null;
  readonly warehouses: readonly Warehouse[];
}

@Component({
  selector: 'app-warehouse-limit-dialog',
  imports: [Alert, Button, DialogShell, FormField, FormRoot, NumberInput, Select, TranslocoPipe],
  templateUrl: './warehouse-limit-dialog.html',
  styleUrl: '../../styles/form-dialog.scss',
})
export class WarehouseLimitDialog {
  protected readonly data = inject<WarehouseLimitDialogData>(DIALOG_DATA);
  private readonly gateway = inject(CatalogGateway);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);

  protected readonly formId = uniqueId('limit-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);
  protected readonly warehouseOptions: Option<string>[] = this.data.warehouses.map((item) => ({
    value: item.id,
    label: item.name,
    description: item.code,
  }));

  protected readonly form = form(
    signal({
      warehouseId: this.data.limit?.warehouseId ?? null,
      minimum: this.data.limit?.minimum ?? null,
      reorderPoint: this.data.limit?.reorderPoint ?? null,
      maximum: this.data.limit?.maximum ?? null,
    }),
    (path) => {
      required(path.warehouseId);
      required(path.minimum);
      min(path.minimum, 0);
      required(path.reorderPoint);
      required(path.maximum);
      // Same rule as the server: 0 <= minimum <= reorder point <= maximum.
      validate(path.reorderPoint, ({ value, valueOf }) =>
        inOrder(valueOf(path.minimum), value()) ? undefined : { kind: 'reorderBelowMinimum' },
      );
      validate(path.maximum, ({ value, valueOf }) =>
        inOrder(valueOf(path.reorderPoint), value()) ? undefined : { kind: 'maximumBelowReorder' },
      );
    },
    {
      submission: {
        action: async (field) => {
          const { warehouseId, minimum, reorderPoint, maximum } = field().value();
          if (
            warehouseId === null ||
            minimum === null ||
            reorderPoint === null ||
            maximum === null
          ) {
            return undefined;
          }
          this.saving.set(true);
          this.failure.set(null);
          try {
            await firstValueFrom(
              this.gateway.setWarehouseLimit(this.data.productId, {
                warehouseId,
                minimum,
                reorderPoint,
                maximum,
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

/** Empty fields are reported by `required`, so they count as correct here. */
function inOrder(low: number | null, high: number | null): boolean {
  return low === null || high === null || low <= high;
}
