import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { MultiSelect } from '@shared/ui/forms/multi-select/multi-select';
import { Option } from '@shared/ui/forms/option';
import { Switch } from '@shared/ui/forms/switch/switch';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { CatalogGateway } from '../../../application/catalog-gateway';
import { Product } from '../../../domain/catalog.model';
import { FailureMessage, toFailureMessage } from '../../failure-message';

export interface ProductStorageDialogData {
  readonly product: Product;
  readonly locations: readonly Option<string>[];
}

@Component({
  selector: 'app-product-storage-dialog',
  imports: [Alert, Button, DialogShell, FormField, FormRoot, MultiSelect, Switch, TranslocoPipe],
  templateUrl: './product-storage-dialog.html',
  styleUrl: '../../styles/form-dialog.scss',
})
export class ProductStorageDialog {
  protected readonly data = inject<ProductStorageDialogData>(DIALOG_DATA);
  private readonly gateway = inject(CatalogGateway);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);

  protected readonly formId = uniqueId('storage-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected readonly form = form(
    signal({
      tracksExpiry: this.data.product.tracksExpiry,
      tracksSerials: this.data.product.tracksSerials,
      allowedLocationIds: this.data.product.allowedLocationIds,
    }),
    {
      submission: {
        action: async (field) => {
          this.saving.set(true);
          this.failure.set(null);
          try {
            await firstValueFrom(this.gateway.setStorage(this.data.product.id, field().value()));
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
