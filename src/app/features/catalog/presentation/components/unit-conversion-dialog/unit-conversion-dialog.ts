import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, min, required } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { NumberInput } from '@shared/ui/forms/number-input/number-input';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { CatalogGateway } from '../../../application/catalog-gateway';
import { localName, UnitOfMeasure } from '../../../domain/catalog.model';
import { FailureMessage, toFailureMessage } from '../../failure-message';

export interface UnitConversionDialogData {
  readonly productId: string;
  /** Name of the base unit, shown beside the number. */
  readonly baseUnit: string;
  readonly units: readonly UnitOfMeasure[];
}

@Component({
  selector: 'app-unit-conversion-dialog',
  imports: [Alert, Button, DialogShell, FormField, FormRoot, NumberInput, Select, TranslocoPipe],
  templateUrl: './unit-conversion-dialog.html',
  styleUrl: '../../styles/form-dialog.scss',
})
export class UnitConversionDialog {
  protected readonly data = inject<UnitConversionDialogData>(DIALOG_DATA);
  private readonly gateway = inject(CatalogGateway);
  private readonly language = inject(TranslocoService).activeLang;
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);

  protected readonly formId = uniqueId('conversion-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected readonly unitOptions = computed<Option<string>[]>(() =>
    this.data.units.map((unit) => ({
      value: unit.id,
      label: localName(unit, this.language()),
      description: unit.code,
    })),
  );

  protected readonly form = form(
    signal({ unitId: null as string | null, unitsInBase: null as number | null }),
    (path) => {
      required(path.unitId);
      required(path.unitsInBase);
      min(path.unitsInBase, 0.000001);
    },
    {
      submission: {
        action: async (field) => {
          const { unitId, unitsInBase } = field().value();
          if (unitId === null || unitsInBase === null) {
            return undefined;
          }
          this.saving.set(true);
          this.failure.set(null);
          try {
            await firstValueFrom(
              this.gateway.addConversion(this.data.productId, { unitId, unitsInBase }),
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
