import { Component, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { IconButton } from '@shared/ui/button/icon-button/icon-button';
import { Card } from '@shared/ui/card/card';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { Icon } from '@shared/ui/icon/icon';
import { KeyValue } from '@shared/ui/key-value/key-value';
import { KeyValueList } from '@shared/ui/key-value/key-value-list/key-value-list';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { ErrorState } from '@shared/ui/state/error-state/error-state';
import { ToastService } from '@shared/ui/toast/toast-service';
import { lastResult } from '@shared/utils/last-result';
import { WarehouseGateway } from '../../../application/warehouse-gateway';
import { PRODUCT_TYPE_KEYS, Warehouse, WarehouseLocation } from '../../../domain/warehouse.model';
import { WarehouseAccess } from '../../warehouse-access';
import { WarehouseActions } from '../../warehouse-actions';
import { LocationDialog, LocationDialogData } from '../location-dialog/location-dialog';
import { WarehouseDialog, WarehouseDialogData } from '../warehouse-dialog/warehouse-dialog';

type LocationColumn = 'code' | 'name' | 'products' | 'status' | 'actions';

@Component({
  selector: 'app-warehouse-details-page',
  imports: [
    Alert,
    Badge,
    Button,
    Card,
    DataTable,
    DataTableCell,
    ErrorState,
    Icon,
    IconButton,
    KeyValue,
    KeyValueList,
    PageHeader,
    Skeleton,
    TranslocoPipe,
  ],
  templateUrl: './warehouse-details-page.html',
  styleUrl: './warehouse-details-page.scss',
})
export class WarehouseDetailsPage {
  readonly id = input.required<string>();

  private readonly gateway = inject(WarehouseGateway);
  private readonly actions = inject(WarehouseActions);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);
  protected readonly canManage = inject(WarehouseAccess).canManage;

  protected readonly saving = signal(false);
  protected readonly warehouse = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.gateway.warehouse(params),
  });
  protected readonly typeKeys = PRODUCT_TYPE_KEYS;
  protected readonly rowKey = (row: WarehouseLocation): string => row.id;

  protected readonly columns = lastResult(
    (
      headers: Readonly<Record<LocationColumn, string>>,
    ): readonly ColumnDef<WarehouseLocation>[] => [
      { key: 'code', header: headers.code, value: (row) => row.code, width: '10rem' },
      { key: 'name', header: headers.name, value: (row) => row.name, wrap: true },
      {
        key: 'products',
        header: headers.products,
        value: (row) => String(row.stockedProducts),
        align: 'end',
      },
      { key: 'status', header: headers.status },
      { key: 'actions', header: headers.actions, align: 'end', width: '8rem' },
    ],
  );

  protected activeLocations(warehouse: Warehouse): number {
    return warehouse.locations.filter((location) => location.isActive).length;
  }

  protected openEdit(warehouse: Warehouse): void {
    this.dialogs
      .open<string, WarehouseDialogData>(WarehouseDialog, {
        data: { warehouse },
        disableClose: true,
      })
      .closed.subscribe((id) => {
        if (id) {
          this.toast.success('warehouses.form.saved');
          this.warehouse.reload();
        }
      });
  }

  protected openLocation(warehouse: Warehouse, location: WarehouseLocation | null): void {
    this.dialogs
      .open<boolean, LocationDialogData>(LocationDialog, {
        data: { warehouseId: warehouse.id, location },
        disableClose: true,
      })
      .closed.subscribe((saved) => {
        if (saved) {
          this.toast.success('warehouses.locations.saved');
          this.warehouse.reload();
        }
      });
  }

  protected async toggle(warehouse: Warehouse): Promise<void> {
    this.saving.set(true);
    if (await this.actions.toggle(warehouse)) {
      this.warehouse.reload();
    }
    this.saving.set(false);
  }

  protected async toggleLocation(warehouse: Warehouse, location: WarehouseLocation): Promise<void> {
    this.saving.set(true);
    if (await this.actions.toggleLocation(warehouse, location)) {
      this.warehouse.reload();
    }
    this.saving.set(false);
  }
}
