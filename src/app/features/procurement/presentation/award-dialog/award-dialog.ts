import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { TextArea } from '@shared/ui/forms/text-area/text-area';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { ProcurementGateway } from '../../application/procurement-gateway';
import { Quotation } from '../../domain/procurement.model';
import { FailureMessage, toFailureMessage } from '../failure-message';

export interface AwardDialogData {
  readonly rfqId: string;
  readonly currencyCode: string;
  readonly quotation: Quotation;
}

@Component({
  selector: 'app-award-dialog',
  imports: [Alert, Button, DialogShell, FormField, FormRoot, TextArea, TranslocoPipe],
  templateUrl: './award-dialog.html',
  styleUrl: '../styles/form-dialog.scss',
})
export class AwardDialog {
  protected readonly data = inject<AwardDialogData>(DIALOG_DATA);
  private readonly gateway = inject(ProcurementGateway);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);

  protected readonly formId = uniqueId('award-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected readonly form = form(
    signal({ reason: '' }),
    (path) => {
      required(path.reason);
    },
    {
      submission: {
        action: async (field) => {
          this.saving.set(true);
          this.failure.set(null);
          const { rfqId, quotation } = this.data;
          const reason = field.reason().value();
          try {
            await firstValueFrom(
              quotation.committeeRequired
                ? this.gateway.propose(rfqId, quotation.id, reason)
                : this.gateway.award(rfqId, quotation.id, reason),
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
