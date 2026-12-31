import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, required } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { WarehouseGateway } from '../../../application/warehouse-gateway';
import { WarehouseLocation } from '../../../domain/warehouse.model';
import { FailureMessage, toFailureMessage } from '../../failure-message';

export interface LocationDialogData {
  readonly warehouseId: string;
  readonly location: WarehouseLocation | null;
}

@Component({
  selector: 'app-location-dialog',
  imports: [Alert, Button, DialogShell, FormField, FormRoot, TextInput, TranslocoPipe],
  templateUrl: './location-dialog.html',
  styleUrl: '../../styles/form-dialog.scss',
})
export class LocationDialog {
  protected readonly data = inject<LocationDialogData>(DIALOG_DATA);
  private readonly gateway = inject(WarehouseGateway);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);

  protected readonly formId = uniqueId('location-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected readonly form = form(
    signal({ code: this.data.location?.code ?? '', name: this.data.location?.name ?? '' }),
    (path) => {
      required(path.code);
      maxLength(path.code, 50);
      required(path.name);
      maxLength(path.name, 200);
    },
    {
      submission: {
        action: async (field) => {
          this.saving.set(true);
          this.failure.set(null);
          const { warehouseId, location } = this.data;
          try {
            await firstValueFrom(
              location
                ? this.gateway.renameLocation(warehouseId, location.id, field().value().name)
                : this.gateway.addLocation(warehouseId, field().value()),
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
