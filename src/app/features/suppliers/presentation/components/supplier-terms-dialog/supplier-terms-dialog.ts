import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, max, min } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { uniqueId } from '@shared/utils/uuid';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { NumberInput } from '@shared/ui/forms/number-input/number-input';
import { firstValueFrom } from 'rxjs';
import { SupplierGateway } from '../../../application/supplier-gateway';
import { SupplierTerms } from '../../../domain/supplier.model';
import { FailureMessage, toFailureMessage } from '../../failure-message';

export interface SupplierTermsDialogData {
  readonly supplierId: string;
  readonly terms: SupplierTerms;
}

@Component({
  selector: 'app-supplier-terms-dialog',
  imports: [Alert, Button, DialogShell, FormField, FormRoot, NumberInput, TranslocoPipe],
  templateUrl: './supplier-terms-dialog.html',
  styleUrl: '../../styles/form-dialog.scss',
})
export class SupplierTermsDialog {
  private readonly data = inject<SupplierTermsDialogData>(DIALOG_DATA);
  private readonly gateway = inject(SupplierGateway);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);

  protected readonly formId = uniqueId('terms-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected readonly form = form(
    signal<SupplierTerms>({ ...this.data.terms }),
    (path) => {
      min(path.paymentTermDays, 0);
      max(path.paymentTermDays, 365);
      min(path.creditLimit, 0);
      min(path.defaultLeadTimeDays, 0);
      max(path.defaultLeadTimeDays, 365);
    },
    {
      submission: {
        action: async (field) => {
          this.saving.set(true);
          this.failure.set(null);
          try {
            await firstValueFrom(this.gateway.updateTerms(this.data.supplierId, field().value()));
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
