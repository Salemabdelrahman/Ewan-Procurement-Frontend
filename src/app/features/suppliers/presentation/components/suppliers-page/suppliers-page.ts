import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { lastResult } from '@shared/utils/last-result';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { IconButton } from '@shared/ui/button/icon-button/icon-button';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { FilterBar } from '@shared/ui/filter-bar/filter-bar';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { SearchInput } from '@shared/ui/search-input/search-input';
import { SupplierGateway } from '../../../application/supplier-gateway';
import {
  localCategory,
  localName,
  SettableSupplierStatus,
  Supplier,
  SUPPLIER_STATUS_KEYS,
  SUPPLIER_STATUSES,
  SupplierStatus,
  SupplierStatusKey,
} from '../../../domain/supplier.model';
import { SUPPLIER_STATUS_TONES } from '../../status-tones';
import { SupplierAccess } from '../../supplier-access';
import { SupplierActions } from '../../supplier-actions';
import { HrVendorDialog } from '../hr-vendor-dialog/hr-vendor-dialog';

type SupplierColumn = 'code' | 'name' | 'taxNumber' | 'category' | 'bank' | 'status' | 'actions';

@Component({
  selector: 'app-suppliers-page',
  imports: [
    Badge,
    Button,
    DataTable,
    DataTableCell,
    FilterBar,
    IconButton,
    PageHeader,
    RouterLink,
    SearchInput,
    Select,
    TranslocoPipe,
  ],
  templateUrl: './suppliers-page.html',
  styleUrl: './suppliers-page.scss',
})
export class SuppliersPage {
  private readonly gateway = inject(SupplierGateway);
  private readonly dialogs = inject(DialogService);
  private readonly actions = inject(SupplierActions);
  protected readonly language = inject(TranslocoService).activeLang;
  protected readonly canManage = inject(SupplierAccess).canManage;

  protected readonly search = signal('');
  protected readonly status = signal<SupplierStatus | null>(null);
  protected readonly statusDraft = signal<SupplierStatus | null>(null);
  protected readonly busyId = signal<string | null>(null);

  protected readonly suppliers = rxResource({
    params: () => ({ search: this.search(), status: this.status() }),
    stream: ({ params }) => this.gateway.suppliers(params),
  });
  protected readonly rows = computed(() =>
    this.suppliers.hasValue() ? this.suppliers.value() : [],
  );
  protected readonly statusKeys = SUPPLIER_STATUS_KEYS;
  protected readonly tones = SUPPLIER_STATUS_TONES;
  protected readonly rowKey = (row: Supplier): string => row.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<SupplierColumn, string>>): readonly ColumnDef<Supplier>[] => [
      { key: 'code', header: headers.code, value: (row) => row.code, width: '8rem' },
      { key: 'name', header: headers.name, wrap: true },
      { key: 'taxNumber', header: headers.taxNumber, value: (row) => row.taxNumber || '—' },
      {
        key: 'category',
        header: headers.category,
        value: (row) => localCategory(row, this.language()),
      },
      { key: 'bank', header: headers.bank },
      { key: 'status', header: headers.status, wrap: true },
      { key: 'actions', header: headers.actions, align: 'end', width: '6rem' },
    ],
  );

  protected readonly statusOptions = lastResult(
    (labels: Readonly<Record<SupplierStatusKey, string>>): readonly Option<SupplierStatus>[] =>
      SUPPLIER_STATUSES.map((status) => ({
        value: status,
        label: labels[SUPPLIER_STATUS_KEYS[status]],
      })),
  );

  protected name(supplier: Supplier): string {
    return localName(supplier, this.language());
  }

  protected other(supplier: Supplier): string {
    return this.language() === 'en' ? supplier.nameAr : supplier.nameEn;
  }

  protected onSearch(text: string): void {
    this.search.set(text);
  }

  protected applyFilters(): void {
    this.status.set(this.statusDraft());
  }

  protected clearFilters(): void {
    this.statusDraft.set(null);
    this.status.set(null);
    this.search.set('');
  }

  protected openLink(): void {
    this.dialogs.open<boolean>(HrVendorDialog, { size: 'lg' }).closed.subscribe((linked) => {
      if (linked) {
        this.suppliers.reload();
      }
    });
  }

  protected async changeStatus(supplier: Supplier, status: SettableSupplierStatus): Promise<void> {
    this.busyId.set(supplier.id);
    const saved = await this.actions.setStatus(supplier, status);
    this.busyId.set(null);
    if (saved) {
      this.suppliers.reload();
    }
  }
}
