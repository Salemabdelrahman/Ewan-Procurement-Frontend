import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, min, required } from '@angular/forms/signals';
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
import { CustodyGateway } from '../../application/custody-gateway';
import { AssetCandidate } from '../../domain/custody.model';
import { EmployeePicker } from '../employee-picker/employee-picker';
import { FailureMessage, toFailureMessage } from '../failure-message';

export interface AssetDialogData {
  readonly candidate: AssetCandidate;
}

@Component({
  selector: 'app-asset-dialog',
  imports: [
    Alert,
    Button,
    DialogShell,
    EmployeePicker,
    FormField,
    FormRoot,
    NumberInput,
    Select,
    TranslocoPipe,
  ],
  templateUrl: './asset-dialog.html',
  styleUrl: '../styles/form-dialog.scss',
})
export class AssetDialog {
  protected readonly candidate = inject<AssetDialogData>(DIALOG_DATA).candidate;
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  private readonly gateway = inject(CustodyGateway);
  protected readonly formId = uniqueId('asset-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);
  protected readonly custodianId = signal<string | null>(null);
  protected readonly missingCustodian = signal(false);
  protected readonly serials: readonly Option<string>[] = this.candidate.serialNumbers.map(
    (item) => ({ value: item, label: item }),
  );

  private readonly model = signal({
    serialNumber: (this.candidate.serialNumbers.length === 1
      ? this.candidate.serialNumbers[0]
      : null) as string | null,
    cost: this.candidate.unitCost as number | null,
  });

  protected readonly form = form(
    this.model,
    (path) => {
      required(path.serialNumber);
      required(path.cost);
      min(path.cost, 0);
    },
    {
      submission: {
        action: async (field) => {
          const value = field().value();
          const custodianId = this.custodianId();
          this.missingCustodian.set(!custodianId);
          if (!custodianId) {
            return undefined;
          }
          this.saving.set(true);
          this.failure.set(null);
          try {
            await firstValueFrom(
              this.gateway.registerAsset({
                goodsReceiptLineId: this.candidate.goodsReceiptLineId,
                serialNumber: value.serialNumber ?? '',
                custodianId,
                acquisitionCost: value.cost ?? 0,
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
