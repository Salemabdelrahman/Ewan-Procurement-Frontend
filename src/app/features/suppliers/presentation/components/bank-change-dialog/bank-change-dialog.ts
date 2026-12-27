import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, required, validate } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { FileUpload, UploadItem } from '@shared/ui/files/file-upload/file-upload';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { SupplierGateway } from '../../../application/supplier-gateway';
import { FailureMessage, toFailureMessage } from '../../failure-message';

export interface BankChangeDialogData {
  readonly supplierId: string;
  readonly supplierCode: string;
}

const SAUDI_IBAN = /^SA\d{22}$/;

function compactIban(value: string): string {
  return value.replace(/\s+/g, '').toUpperCase();
}

@Component({
  selector: 'app-bank-change-dialog',
  imports: [Alert, Button, DialogShell, FileUpload, FormField, FormRoot, TextInput, TranslocoPipe],
  templateUrl: './bank-change-dialog.html',
  styleUrl: '../../styles/form-dialog.scss',
})
export class BankChangeDialog {
  protected readonly data = inject<BankChangeDialogData>(DIALOG_DATA);
  private readonly gateway = inject(SupplierGateway);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);

  protected readonly formId = uniqueId('bank-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);
  protected readonly files = signal<readonly UploadItem[]>([]);
  protected readonly requestId = signal<string | null>(null);
  protected readonly missingProof = computed(
    () => !this.files().some((item) => item.status === 'ready'),
  );
  protected readonly showProofError = signal(false);

  protected readonly form = form(
    signal({ iban: '', bankName: '' }),
    (path) => {
      required(path.iban);
      validate(path.iban, ({ value }) =>
        !value() || SAUDI_IBAN.test(compactIban(value())) ? undefined : { kind: 'iban' },
      );
      required(path.bankName);
      maxLength(path.bankName, 200);
    },
    {
      submission: {
        action: async (field) => {
          if (this.requestId() === null && this.missingProof()) {
            this.showProofError.set(true);
            return undefined;
          }
          const { iban, bankName } = field().value();
          this.saving.set(true);
          this.failure.set(null);
          try {
            let requestId = this.requestId();
            if (requestId === null) {
              requestId = await firstValueFrom(
                this.gateway.requestBankChange(this.data.supplierId, {
                  iban: compactIban(iban),
                  bankName: bankName.trim(),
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

  private async sendFiles(requestId: string): Promise<void> {
    for (const item of this.files().filter((entry) => entry.status === 'ready')) {
      await firstValueFrom(this.gateway.uploadFile('SupplierBankChange', requestId, item.file));
      this.files.update((items) => items.filter((entry) => entry.id !== item.id));
    }
  }
}
