import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { mapHttpError } from '@core/errors/map-http-error';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { MultiSelect } from '@shared/ui/forms/multi-select/multi-select';
import { Option } from '@shared/ui/forms/option';
import { ToastService } from '@shared/ui/toast/toast-service';
import { firstValueFrom } from 'rxjs';
import { OrganizationGateway } from '../../application/organization-gateway';

export interface CompanyAccessDialogData {
  readonly companyId: string;
  readonly companyName: string;
}

/**
 * Employees of other companies who may also switch to this company (HR "Users with access").
 * Employees of the company itself already have access and are not listed.
 */
@Component({
  selector: 'app-company-access-dialog',
  imports: [Alert, Button, DialogShell, MultiSelect, TranslocoPipe],
  templateUrl: './company-access-dialog.html',
  styleUrl: './company-access-dialog.scss',
})
export class CompanyAccessDialog {
  protected readonly data = inject<CompanyAccessDialogData>(DIALOG_DATA);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  private readonly gateway = inject(OrganizationGateway);
  private readonly toast = inject(ToastService);

  protected readonly access = rxResource({
    stream: () => this.gateway.companyAccess(this.data.companyId),
  });
  protected readonly options = computed<Option<string>[]>(() =>
    (this.access.value()?.employees ?? []).map((employee) => ({
      value: employee.id,
      label: employee.name,
      description: `${employee.number} · ${employee.companyName}`,
    })),
  );
  protected readonly selected = linkedSignal<readonly string[]>(
    () => this.access.value()?.employeeIds ?? [],
  );
  protected readonly saving = signal(false);
  protected readonly failure = signal<string | null>(null);

  protected async save(): Promise<void> {
    this.saving.set(true);
    this.failure.set(null);
    try {
      await firstValueFrom(this.gateway.saveCompanyAccess(this.data.companyId, this.selected()));
      this.toast.success('organization.access.saved');
      this.ref.close(true);
    } catch (error) {
      this.failure.set(mapHttpError(error).messageKey);
    } finally {
      this.saving.set(false);
    }
  }
}
