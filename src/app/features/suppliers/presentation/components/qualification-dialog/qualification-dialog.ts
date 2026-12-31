import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { form, FormField, FormRoot, max, maxLength, min, required } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { NumberInput } from '@shared/ui/forms/number-input/number-input';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { Switch } from '@shared/ui/forms/switch/switch';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
import { SearchInput } from '@shared/ui/search-input/search-input';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { SupplierGateway } from '../../../application/supplier-gateway';
import { localName } from '../../../domain/supplier.model';
import { FailureMessage, toFailureMessage } from '../../failure-message';

export interface QualificationDialogData {
  readonly supplierId: string;
  readonly defaultLeadTimeDays: number | null;
}

@Component({
  selector: 'app-qualification-dialog',
  imports: [
    Alert,
    Button,
    DialogShell,
    FormField,
    FormRoot,
    NumberInput,
    SearchInput,
    Select,
    Switch,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './qualification-dialog.html',
  styleUrl: '../../styles/form-dialog.scss',
})
export class QualificationDialog {
  private readonly data = inject<QualificationDialogData>(DIALOG_DATA);
  private readonly gateway = inject(SupplierGateway);
  private readonly language = inject(TranslocoService).activeLang;
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);

  protected readonly formId = uniqueId('qualification-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);
  protected readonly search = signal('');
  protected readonly products = rxResource({
    params: () => this.search(),
    stream: ({ params }) => this.gateway.products(params),
  });
  protected readonly productOptions = computed<Option<string>[]>(() =>
    (this.products.hasValue() ? this.products.value() : []).map((product) => ({
      value: product.id,
      label: localName(product, this.language()),
      description: product.code,
    })),
  );

  protected readonly form = form(
    signal({
      productId: null as string | null,
      supplierSku: '',
      leadTimeDays: this.data.defaultLeadTimeDays,
      isPreferred: false,
    }),
    (path) => {
      required(path.productId);
      required(path.supplierSku);
      maxLength(path.supplierSku, 100);
      required(path.leadTimeDays);
      min(path.leadTimeDays, 0);
      max(path.leadTimeDays, 365);
    },
    {
      submission: {
        action: async (field) => {
          const { productId, supplierSku, leadTimeDays, isPreferred } = field().value();
          if (productId === null || leadTimeDays === null) {
            return undefined;
          }
          this.saving.set(true);
          this.failure.set(null);
          try {
            await firstValueFrom(
              this.gateway.requestQualification(this.data.supplierId, {
                productId,
                supplierSku: supplierSku.trim(),
                leadTimeDays,
                isPreferred,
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
