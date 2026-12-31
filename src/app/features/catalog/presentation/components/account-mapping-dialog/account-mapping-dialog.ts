import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, required } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { CatalogGateway } from '../../../application/catalog-gateway';
import {
  ACCOUNT_PURPOSE_KEYS,
  ACCOUNT_PURPOSES,
  AccountPurpose,
  AccountPurposeKey,
} from '../../../domain/catalog.model';
import { FailureMessage, toFailureMessage } from '../../failure-message';
import { lastResult } from '../../last-result';

export interface AccountMappingDialogData {
  readonly productId: string;
}

@Component({
  selector: 'app-account-mapping-dialog',
  imports: [Alert, Button, DialogShell, FormField, FormRoot, Select, TextInput, TranslocoPipe],
  templateUrl: './account-mapping-dialog.html',
  styleUrl: '../../styles/form-dialog.scss',
})
export class AccountMappingDialog {
  private readonly data = inject<AccountMappingDialogData>(DIALOG_DATA);
  private readonly gateway = inject(CatalogGateway);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);

  protected readonly formId = uniqueId('account-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected readonly purposeOptions = lastResult(
    (labels: Readonly<Record<AccountPurposeKey, string>>): readonly Option<AccountPurpose>[] =>
      ACCOUNT_PURPOSES.map((purpose) => ({
        value: purpose,
        label: labels[ACCOUNT_PURPOSE_KEYS[purpose]],
      })),
  );

  protected readonly form = form(
    signal({ purpose: null as AccountPurpose | null, accountCode: '', costCenter: '' }),
    (path) => {
      required(path.purpose);
      required(path.accountCode);
      maxLength(path.accountCode, 100);
      maxLength(path.costCenter, 64);
    },
    {
      submission: {
        action: async (field) => {
          const { purpose, accountCode, costCenter } = field().value();
          if (purpose === null) {
            return undefined;
          }
          this.saving.set(true);
          this.failure.set(null);
          try {
            await firstValueFrom(
              this.gateway.setAccountMapping(this.data.productId, {
                purpose,
                accountCode: accountCode.trim(),
                costCenter: costCenter.trim() || null,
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
