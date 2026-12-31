import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { disabled, form, FormField, FormRoot, required } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { mapHttpError } from '@core/errors/map-http-error';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { Checkbox } from '@shared/ui/forms/checkbox/checkbox';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { OrganizationGateway } from '../../application/organization-gateway';
import { OrgUnit } from '../../domain/organization.model';

export interface UnitDialogData {
  readonly companyId: string;
  /** Set when adding a unit under another one. */
  readonly parent?: { readonly id: string; readonly name: string };
  /** Set when editing. */
  readonly unit?: OrgUnit;
}

@Component({
  selector: 'app-unit-dialog',
  imports: [
    Alert,
    Button,
    Checkbox,
    DialogShell,
    FormField,
    FormRoot,
    Select,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './unit-dialog.html',
  styleUrl: '../styles/form-dialog.scss',
})
export class UnitDialog {
  protected readonly data = inject<UnitDialogData>(DIALOG_DATA);
  private readonly gateway = inject(OrganizationGateway);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);

  protected readonly isEdit = !!this.data.unit;
  protected readonly formId = uniqueId('unit-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<string | null>(null);

  protected readonly typeSource = rxResource({ stream: () => this.gateway.unitTypes() });
  protected readonly types = computed<Option<string>[]>(() =>
    (this.typeSource.value() ?? []).map((type) => ({ value: type.id, label: type.name })),
  );
  protected readonly peopleSource = rxResource({ stream: () => this.gateway.people() });
  protected readonly people = computed<Option<string>[]>(() =>
    (this.peopleSource.value() ?? []).map((person) => ({ value: person.id, label: person.name })),
  );

  protected readonly form = form(
    signal({
      nameAr: this.data.unit?.nameAr ?? '',
      nameEn: this.data.unit?.nameEn ?? '',
      code: this.data.unit?.code ?? '',
      accountCode: this.data.unit?.accountCode ?? '',
      typeId: this.data.unit?.type.id ?? (null as string | null),
      managerId: this.data.unit?.manager?.id ?? (null as string | null),
      isActive: this.data.unit?.isActive ?? true,
    }),
    (path) => {
      required(path.nameAr);
      required(path.nameEn);
      required(path.typeId);
      disabled(path.accountCode, () => this.isEdit);
    },
    {
      submission: {
        action: async (field) => {
          const value = field().value();
          this.saving.set(true);
          this.failure.set(null);
          try {
            await firstValueFrom(
              this.gateway.saveUnit({
                ...value,
                id: this.data.unit?.id,
                companyId: this.data.companyId,
                parentId: this.data.unit?.parentId ?? this.data.parent?.id ?? null,
                typeId: value.typeId ?? '',
              }),
            );
            this.ref.close(true);
          } catch (error) {
            const appError = mapHttpError(error);
            this.failure.set(
              appError.code === 'CODE_DUPLICATE'
                ? 'organization.units.codeDuplicate'
                : appError.messageKey,
            );
          } finally {
            this.saving.set(false);
          }
          return undefined;
        },
      },
    },
  );
}
