import { DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, required, validate } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { NumberInput } from '@shared/ui/forms/number-input/number-input';
import { TextArea } from '@shared/ui/forms/text-area/text-area';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { CustodyGateway } from '../../application/custody-gateway';
import { EmployeePicker } from '../employee-picker/employee-picker';
import { FailureMessage, toFailureMessage } from '../failure-message';

@Component({
  selector: 'app-advance-dialog',
  imports: [
    Alert,
    Button,
    DialogShell,
    EmployeePicker,
    FormField,
    FormRoot,
    NumberInput,
    TextArea,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './advance-dialog.html',
  styleUrl: '../styles/form-dialog.scss',
})
export class AdvanceDialog {
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  private readonly gateway = inject(CustodyGateway);
  protected readonly formId = uniqueId('advance-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);
  protected readonly employeeId = signal<string | null>(null);
  protected readonly missingEmployee = signal(false);

  private readonly model = signal({
    amount: null as number | null,
    currencyCode: 'SAR',
    purpose: '',
  });

  protected readonly form = form(
    this.model,
    (path) => {
      required(path.amount);
      validate(path.amount, ({ value }) => {
        const amount = value();
        return amount !== null && amount <= 0 ? { kind: 'required' } : undefined;
      });
      required(path.currencyCode);
      validate(path.currencyCode, ({ value }) =>
        value().trim().length === 3 ? undefined : { kind: 'required' },
      );
      required(path.purpose);
    },
    {
      submission: {
        action: async (field) => {
          const value = field().value();
          const employeeId = this.employeeId();
          this.missingEmployee.set(!employeeId);
          if (!employeeId) {
            return undefined;
          }
          this.saving.set(true);
          this.failure.set(null);
          try {
            await firstValueFrom(
              this.gateway.createAdvance({
                employeeId,
                amount: value.amount ?? 0,
                currencyCode: value.currencyCode.trim(),
                purpose: value.purpose.trim(),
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
