import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, required } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { FileUpload, UploadItem } from '@shared/ui/files/file-upload/file-upload';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { TextArea } from '@shared/ui/forms/text-area/text-area';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { CatalogGateway } from '../../../application/catalog-gateway';
import { Category, localName, UnitOfMeasure } from '../../../domain/catalog.model';
import { categoryOptions } from '../../category-options';
import { FailureMessage, toFailureMessage } from '../../failure-message';
import { SimilarProducts } from '../similar-products/similar-products';

export interface ProductRequestDialogData {
  readonly units: readonly UnitOfMeasure[];
  readonly categories: readonly Category[];
}

@Component({
  selector: 'app-product-request-dialog',
  imports: [
    Alert,
    Button,
    DialogShell,
    FileUpload,
    FormField,
    FormRoot,
    Select,
    SimilarProducts,
    TextArea,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './product-request-dialog.html',
  styleUrl: '../../styles/form-dialog.scss',
})
export class ProductRequestDialog {
  private readonly data = inject<ProductRequestDialogData>(DIALOG_DATA);
  private readonly gateway = inject(CatalogGateway);
  private readonly language = inject(TranslocoService).activeLang;
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);

  protected readonly formId = uniqueId('request-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);
  protected readonly files = signal<readonly UploadItem[]>([]);
  /** Set once the request is saved. A retry then sends only the files that are left. */
  protected readonly requestId = signal<string | null>(null);

  protected readonly unitOptions = computed<Option<string>[]>(() =>
    this.data.units.map((unit) => ({
      value: unit.id,
      label: localName(unit, this.language()),
      description: unit.code,
    })),
  );
  protected readonly categoryOptions = categoryOptions(this.data.categories);

  protected readonly form = form(
    signal({
      name: '',
      unitId: null as string | null,
      categoryId: null as string | null,
      specifications: '',
      reason: '',
    }),
    (path) => {
      required(path.name);
      maxLength(path.name, 200);
      required(path.unitId);
      maxLength(path.specifications, 2000);
      required(path.reason);
      maxLength(path.reason, 1000);
    },
    {
      submission: {
        action: async (field) => {
          const { name, unitId, categoryId, specifications, reason } = field().value();
          if (unitId === null) {
            return undefined;
          }
          this.saving.set(true);
          this.failure.set(null);
          try {
            let requestId = this.requestId();
            if (requestId === null) {
              requestId = await firstValueFrom(
                this.gateway.createRequest({
                  name: name.trim(),
                  unitId,
                  categoryId,
                  specifications: specifications.trim() || null,
                  reason: reason.trim(),
                }),
              );
              this.requestId.set(requestId);
            }
            await this.sendFiles(requestId);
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

  /** One after another; each saved file leaves the list, so it is never sent twice. */
  private async sendFiles(requestId: string): Promise<void> {
    for (const item of this.files().filter((entry) => entry.status === 'ready')) {
      await firstValueFrom(
        this.gateway.uploadAttachment('ProductCreationRequest', requestId, item.file),
      );
      this.files.update((items) => items.filter((entry) => entry.id !== item.id));
    }
  }
}
