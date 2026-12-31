import { DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { lastResult } from '@shared/utils/last-result';
import { Alert } from '@shared/ui/alert/alert';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { SearchInput } from '@shared/ui/search-input/search-input';
import { ToastService } from '@shared/ui/toast/toast-service';
import { firstValueFrom } from 'rxjs';
import { SupplierGateway } from '../../../application/supplier-gateway';
import { HrVendor, localCategory, localName } from '../../../domain/supplier.model';
import { FailureMessage, toFailureMessage } from '../../failure-message';

type VendorColumn = 'name' | 'category' | 'taxNumber' | 'cr' | 'currency' | 'actions';

@Component({
  selector: 'app-hr-vendor-dialog',
  imports: [
    Alert,
    Badge,
    Button,
    DataTable,
    DataTableCell,
    DialogShell,
    RouterLink,
    SearchInput,
    TranslocoPipe,
  ],
  templateUrl: './hr-vendor-dialog.html',
  styleUrl: '../../styles/form-dialog.scss',
})
export class HrVendorDialog {
  private readonly gateway = inject(SupplierGateway);
  private readonly toast = inject(ToastService);
  private readonly language = inject(TranslocoService).activeLang;
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);

  protected readonly search = signal('');
  protected readonly busyId = signal<number | null>(null);
  protected readonly linkedAny = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected readonly vendors = rxResource({
    params: () => this.search(),
    stream: ({ params }) => this.gateway.hrVendors(params),
  });
  protected readonly rows = computed(() => (this.vendors.hasValue() ? this.vendors.value() : []));
  protected readonly rowKey = (row: HrVendor): string => String(row.id);

  protected readonly columns = lastResult(
    (headers: Readonly<Record<VendorColumn, string>>): readonly ColumnDef<HrVendor>[] => [
      { key: 'name', header: headers.name, wrap: true },
      {
        key: 'category',
        header: headers.category,
        value: (row) => localCategory(row, this.language()),
      },
      { key: 'taxNumber', header: headers.taxNumber, value: (row) => row.taxNumber ?? '—' },
      {
        key: 'cr',
        header: headers.cr,
        value: (row) => row.commercialRegistrationNumber ?? '—',
      },
      { key: 'currency', header: headers.currency, value: (row) => row.currencyCode },
      { key: 'actions', header: headers.actions, align: 'end' },
    ],
  );

  protected name(vendor: HrVendor): string {
    return localName(vendor, this.language());
  }

  protected async link(vendor: HrVendor): Promise<void> {
    this.busyId.set(vendor.id);
    this.failure.set(null);
    try {
      await firstValueFrom(this.gateway.linkHrVendor(vendor.id));
      this.linkedAny.set(true);
      this.toast.success('suppliers.link.done', { name: this.name(vendor) });
      this.vendors.reload();
    } catch (error) {
      this.failure.set(toFailureMessage(mapHttpError(error)));
    } finally {
      this.busyId.set(null);
    }
  }
}
