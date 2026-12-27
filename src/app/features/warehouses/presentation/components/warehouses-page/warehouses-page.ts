import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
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
import { ToastService } from '@shared/ui/toast/toast-service';
import { lastResult } from '@shared/utils/last-result';
import { WarehouseGateway } from '../../../application/warehouse-gateway';
import { PRODUCT_TYPE_KEYS, Warehouse } from '../../../domain/warehouse.model';
import { WarehouseAccess } from '../../warehouse-access';
import { WarehouseActions } from '../../warehouse-actions';
import { WarehouseDialog, WarehouseDialogData } from '../warehouse-dialog/warehouse-dialog';

type WarehouseColumn =
  'code' | 'name' | 'manager' | 'types' | 'locations' | 'products' | 'status' | 'actions';
type StatusFilter = 'active' | 'inactive';

@Component({
  selector: 'app-warehouses-page',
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
  templateUrl: './warehouses-page.html',
  styleUrl: './warehouses-page.scss',
})
export class WarehousesPage {
  private readonly gateway = inject(WarehouseGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly actions = inject(WarehouseActions);
  protected readonly canManage = inject(WarehouseAccess).canManage;

  protected readonly search = signal('');
  protected readonly status = signal<StatusFilter | null>(null);
  protected readonly statusDraft = signal<StatusFilter | null>(null);
  protected readonly busyId = signal<string | null>(null);

  protected readonly warehouses = rxResource({
    params: () => this.search(),
    stream: ({ params }) => this.gateway.warehouses(params),
  });
  protected readonly rows = computed(() => {
    const status = this.status();
    const items = this.warehouses.hasValue() ? this.warehouses.value() : [];
    return status ? items.filter((item) => item.isActive === (status === 'active')) : items;
  });
  protected readonly typeKeys = PRODUCT_TYPE_KEYS;
  protected readonly rowKey = (row: Warehouse): string => row.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<WarehouseColumn, string>>): readonly ColumnDef<Warehouse>[] => [
      { key: 'code', header: headers.code, value: (row) => row.code, width: '8rem' },
      { key: 'name', header: headers.name, wrap: true },
      { key: 'manager', header: headers.manager, value: (row) => row.managerName ?? '—' },
      { key: 'types', header: headers.types, wrap: true },
      {
        key: 'locations',
        header: headers.locations,
        value: (row) => String(row.locations.filter((location) => location.isActive).length),
        align: 'end',
      },
      {
        key: 'products',
        header: headers.products,
        value: (row) => String(row.stockedProducts),
        align: 'end',
      },
      { key: 'status', header: headers.status },
      { key: 'actions', header: headers.actions, align: 'end', width: '6rem' },
    ],
  );

  protected readonly statusOptions = lastResult(
    (labels: Readonly<Record<StatusFilter, string>>): readonly Option<StatusFilter>[] => [
      { value: 'active', label: labels.active },
      { value: 'inactive', label: labels.inactive },
    ],
  );

  protected applyFilters(): void {
    this.status.set(this.statusDraft());
  }

  protected clearFilters(): void {
    this.statusDraft.set(null);
    this.status.set(null);
    this.search.set('');
  }

  protected openAdd(): void {
    this.dialogs
      .open<string, WarehouseDialogData>(WarehouseDialog, {
        data: { warehouse: null },
        disableClose: true,
        size: 'lg',
      })
      .closed.subscribe((id) => {
        if (id) {
          this.toast.success('warehouses.form.created');
          void this.router.navigate(['/warehouses', id]);
        }
      });
  }

  protected async toggle(warehouse: Warehouse): Promise<void> {
    this.busyId.set(warehouse.id);
    const saved = await this.actions.toggle(warehouse);
    this.busyId.set(null);
    if (saved) {
      this.warehouses.reload();
    }
  }
}
