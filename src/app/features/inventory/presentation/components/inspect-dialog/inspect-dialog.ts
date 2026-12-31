import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { lastResult } from '@shared/utils/last-result';
import { uniqueId, uuid } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { InventoryGateway } from '../../../application/inventory-gateway';
import { StockConditionKey } from '../../../domain/inventory.model';
import {
  INSPECTION_CONDITIONS,
  InspectionCondition,
  PendingReturn,
} from '../../../domain/inventory-operations.model';
import { FailureMessage, toFailureMessage } from '../../failure-message';

export interface InspectDialogData {
  readonly item: PendingReturn;
}

const KEYS: Readonly<Record<InspectionCondition, Exclude<StockConditionKey, 'expired'>>> = {
  1: 'usable',
  2: 'inspection',
  3: 'damaged',
};

@Component({
  selector: 'app-inspect-dialog',
  imports: [Alert, Button, DialogShell, FormField, FormRoot, Select, TranslocoPipe],
  templateUrl: './inspect-dialog.html',
  styleUrl: '../../styles/form-dialog.scss',
})
export class InspectDialog {
  protected readonly item = inject<InspectDialogData>(DIALOG_DATA).item;
  private readonly gateway = inject(InventoryGateway);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  private readonly operationKey = uuid();

  protected readonly formId = uniqueId('inspect-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected readonly conditionOptions = lastResult(
    (
      labels: Readonly<Record<Exclude<StockConditionKey, 'expired'>, string>>,
    ): readonly Option<InspectionCondition>[] =>
      INSPECTION_CONDITIONS.map((value) => ({ value, label: labels[KEYS[value]] })),
  );

  protected readonly form = form(
    signal({ condition: 1 as InspectionCondition | null }),
    (path) => {
      required(path.condition);
    },
    {
      submission: {
        action: async (field) => {
          this.saving.set(true);
          this.failure.set(null);
          try {
            await firstValueFrom(
              this.gateway.inspectReturn(
                this.item.id,
                field.condition().value() ?? 2,
                this.operationKey,
              ),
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
