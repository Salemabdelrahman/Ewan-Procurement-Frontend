import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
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
import { Company } from '../../domain/organization.model';

export interface CompanyDialogData {
  readonly company?: Company;
}

@Component({
  selector: 'app-company-dialog',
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
  templateUrl: './company-dialog.html',
  styleUrl: '../styles/form-dialog.scss',
})
export class CompanyDialog {
  private readonly data = inject<CompanyDialogData>(DIALOG_DATA);
  private readonly gateway = inject(OrganizationGateway);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);

  protected readonly isEdit = !!this.data.company;
  protected readonly formId = uniqueId('company-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<string | null>(null);

  protected readonly peopleSource = rxResource({ stream: () => this.gateway.people() });
  protected readonly people = computed<Option<string>[]>(() =>
    (this.peopleSource.value() ?? []).map((person) => ({ value: person.id, label: person.name })),
  );

  protected readonly form = form(
    signal({
      nameAr: this.data.company?.nameAr ?? '',
      nameEn: this.data.company?.nameEn ?? '',
      generalManagerId: this.data.company?.generalManager?.id ?? (null as string | null),
      executiveManagerId: this.data.company?.executiveManager?.id ?? (null as string | null),
      isActive: this.data.company?.isActive ?? true,
    }),
    (path) => {
      required(path.nameAr);
      required(path.nameEn);
    },
    {
      submission: {
        action: async (field) => {
          this.saving.set(true);
          this.failure.set(null);
          try {
            await firstValueFrom(
              this.gateway.saveCompany({ id: this.data.company?.id, ...field().value() }),
            );
            this.ref.close(true);
          } catch (error) {
            this.failure.set(mapHttpError(error).messageKey);
          } finally {
            this.saving.set(false);
          }
          return undefined;
        },
      },
    },
  );
}
