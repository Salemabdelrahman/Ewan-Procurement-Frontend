import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, required, validate } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { NumberInput } from '@shared/ui/forms/number-input/number-input';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { CustodyGateway } from '../../application/custody-gateway';
import { Advance, money } from '../../domain/custody.model';
import { FailureMessage, toFailureMessage } from '../failure-message';

export interface SettleDialogData {
  readonly advance: Advance;
}

@Component({
  selector: 'app-settle-dialog',
  imports: [Alert, Button, DialogShell, FormField, FormRoot, NumberInput, TextInput, TranslocoPipe],
  templateUrl: './settle-dialog.html',
  styleUrl: '../styles/form-dialog.scss',
})
export class SettleDialog {
  protected readonly advance = inject<SettleDialogData>(DIALOG_DATA).advance;
  protected readonly amount = money;
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  private readonly gateway = inject(CustodyGateway);
  protected readonly formId = uniqueId('settle-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  private readonly model = signal({
    documented: null as number | null,
    returned: null as number | null,
    evidence: '',
  });

  protected readonly form = form(
    this.model,
    (path) => {
      required(path.evidence);
      validate(path.documented, ({ value, valueOf }) => {
        const total = (value() ?? 0) + (valueOf(path.returned) ?? 0);
        return total > 0 && total <= this.advance.outstandingAmount
          ? undefined
          : { kind: 'required' };
      });
    },
    {
      submission: {
        action: async (field) => {
          const value = field().value();
          this.saving.set(true);
          this.failure.set(null);
          try {
            await firstValueFrom(
              this.gateway.settle(this.advance.id, {
                documentedAmount: value.documented ?? 0,
                returnedCashAmount: value.returned ?? 0,
                evidenceReference: value.evidence.trim(),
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
