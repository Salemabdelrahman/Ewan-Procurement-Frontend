import { DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, max, maxLength, min, required } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { NumberInput } from '@shared/ui/forms/number-input/number-input';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { CatalogGateway } from '../../../application/catalog-gateway';
import { FailureMessage, toFailureMessage } from '../../failure-message';

@Component({
  selector: 'app-unit-of-measure-dialog',
  imports: [Alert, Button, DialogShell, FormField, FormRoot, NumberInput, TextInput, TranslocoPipe],
  templateUrl: './unit-of-measure-dialog.html',
  styleUrl: '../../styles/form-dialog.scss',
})
export class UnitOfMeasureDialog {
  private readonly gateway = inject(CatalogGateway);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);

  protected readonly formId = uniqueId('unit-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected readonly form = form(
    signal({ code: '', nameAr: '', nameEn: '', decimalPlaces: 0 as number | null }),
    (path) => {
      required(path.code);
      maxLength(path.code, 20);
      required(path.nameAr);
      maxLength(path.nameAr, 200);
      required(path.nameEn);
      maxLength(path.nameEn, 200);
      required(path.decimalPlaces);
      min(path.decimalPlaces, 0);
      max(path.decimalPlaces, 6);
    },
    {
      submission: {
        action: async (field) => {
          const value = field().value();
          if (value.decimalPlaces === null) {
            return undefined;
          }
          this.saving.set(true);
          this.failure.set(null);
          try {
            await firstValueFrom(
              this.gateway.createUnit({
                code: value.code.trim(),
                nameAr: value.nameAr.trim(),
                nameEn: value.nameEn.trim(),
                decimalPlaces: value.decimalPlaces,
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
