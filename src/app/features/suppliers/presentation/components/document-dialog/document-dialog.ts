import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, required } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { FileUpload, UploadItem } from '@shared/ui/files/file-upload/file-upload';
import { DateInput } from '@shared/ui/forms/date-input/date-input';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { SupplierGateway } from '../../../application/supplier-gateway';
import { DOCUMENT_TYPES } from '../../../domain/supplier.model';
import { FailureMessage, toFailureMessage } from '../../failure-message';

export interface DocumentDialogData {
  readonly supplierId: string;
  readonly type: string | null;
}

function today(): string {
  const now = new Date();
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

@Component({
  selector: 'app-document-dialog',
  imports: [
    Alert,
    Button,
    DateInput,
    DialogShell,
    FileUpload,
    FormField,
    FormRoot,
    Select,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './document-dialog.html',
  styleUrl: '../../styles/form-dialog.scss',
})
export class DocumentDialog {
  private readonly data = inject<DocumentDialogData>(DIALOG_DATA);
  private readonly gateway = inject(SupplierGateway);
  private readonly i18n = inject(TranslocoService);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);

  protected readonly formId = uniqueId('document-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);
  protected readonly files = signal<readonly UploadItem[]>([]);
  protected readonly showFileError = signal(false);
  protected readonly earliest = today();
  private readonly evidenceId = signal<string | null>(null);
  protected readonly evidenceSaved = computed(() => this.evidenceId() !== null);
  protected readonly hasFile = computed(() => this.files().some((item) => item.status === 'ready'));

  protected readonly typeOptions = computed<Option<string>[]>(() => {
    this.i18n.activeLang();
    const known: string[] = [...DOCUMENT_TYPES];
    const extra = this.data.type && !known.includes(this.data.type) ? [this.data.type] : [];
    return [...known, ...extra].map((type) => ({
      value: type,
      label: known.includes(type) ? this.i18n.translate(`suppliers.documents.types.${type}`) : type,
    }));
  });

  protected readonly form = form(
    signal({ type: this.data.type, number: '', expiresOn: '' }),
    (path) => {
      required(path.type);
      required(path.number);
      maxLength(path.number, 100);
      required(path.expiresOn);
    },
    {
      submission: {
        action: async (field) => {
          const { type, number, expiresOn } = field().value();
          const file = this.files().find((item) => item.status === 'ready');
          if (type === null) {
            return undefined;
          }
          if (this.evidenceId() === null && !file) {
            this.showFileError.set(true);
            return undefined;
          }
          this.saving.set(true);
          this.failure.set(null);
          try {
            let evidenceId = this.evidenceId();
            if (evidenceId === null && file) {
              evidenceId = await firstValueFrom(
                this.gateway.uploadFile('Supplier', this.data.supplierId, file.file),
              );
              this.evidenceId.set(evidenceId);
            }
            if (evidenceId !== null) {
              await firstValueFrom(
                this.gateway.registerDocument(this.data.supplierId, {
                  type,
                  number: number.trim(),
                  expiresOn,
                  evidenceId,
                }),
              );
              this.ref.close(true);
            }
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
