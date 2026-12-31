import { booleanAttribute, Component, computed, inject, input, output } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { IconButton } from '@shared/ui/button/icon-button/icon-button';
import { Card } from '@shared/ui/card/card';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { ToastService } from '@shared/ui/toast/toast-service';
import { CatalogGateway } from '../../../application/catalog-gateway';
import { WarehouseLimit } from '../../../domain/catalog.model';
import { CatalogAccess } from '../../catalog-access';
import { lastResult } from '../../last-result';
import {
  WarehouseLimitDialog,
  WarehouseLimitDialogData,
} from '../warehouse-limit-dialog/warehouse-limit-dialog';

type LimitColumn = 'warehouse' | 'minimum' | 'reorderPoint' | 'maximum' | 'actions';

/** Minimum, reorder point and maximum of a product in each warehouse. */
@Component({
  selector: 'app-product-limits-card',
  imports: [Alert, Button, Card, DataTable, DataTableCell, IconButton, TranslocoPipe],
  templateUrl: './product-limits-card.html',
})
export class ProductLimitsCard {
  readonly productId = input.required<string>();
  readonly limits = input.required<readonly WarehouseLimit[]>();
  readonly loading = input(false, { transform: booleanAttribute });
  readonly failed = input(false, { transform: booleanAttribute });
  /** The list must be read again. */
  readonly changed = output();

  private readonly gateway = inject(CatalogGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);
  protected readonly canManage = inject(CatalogAccess).canManage;

  protected readonly warehouses = rxResource({ stream: () => this.gateway.warehouses() });
  private readonly warehouseList = computed(() =>
    this.warehouses.hasValue() ? this.warehouses.value() : [],
  );
  /** Warehouses without limits yet. */
  protected readonly available = computed(() => {
    const used = new Set(this.limits().map((item) => item.warehouseId));
    return this.warehouseList().filter((warehouse) => !used.has(warehouse.id));
  });
  protected readonly noWarehouses = computed(
    () => this.warehouses.hasValue() && this.warehouseList().length === 0,
  );
  protected readonly rowKey = (row: WarehouseLimit): string => row.warehouseId;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<LimitColumn, string>>): readonly ColumnDef<WarehouseLimit>[] => [
      { key: 'warehouse', header: headers.warehouse, value: (row) => this.warehouseName(row) },
      { key: 'minimum', header: headers.minimum, value: (row) => row.minimum, align: 'center' },
      {
        key: 'reorderPoint',
        header: headers.reorderPoint,
        value: (row) => row.reorderPoint,
        align: 'center',
      },
      { key: 'maximum', header: headers.maximum, value: (row) => row.maximum, align: 'center' },
      { key: 'actions', header: headers.actions, align: 'end', width: '6rem' },
    ],
  );

  /** Without `limit` the dialog adds a warehouse; with it the same warehouse is edited. */
  protected open(limit: WarehouseLimit | null): void {
    const data: WarehouseLimitDialogData = {
      productId: this.productId(),
      limit,
      warehouses: limit
        ? [
            {
              id: limit.warehouseId,
              code: limit.warehouseCode,
              name: this.warehouseName(limit),
              locations: [],
            },
          ]
        : this.available(),
    };
    this.dialogs
      .open<boolean, WarehouseLimitDialogData>(WarehouseLimitDialog, { data, disableClose: true })
      .closed.subscribe((saved) => {
        if (saved) {
          this.toast.success('catalog.limits.saved');
          this.changed.emit();
        }
      });
  }

  private warehouseName(limit: WarehouseLimit): string {
    const warehouse = this.warehouseList().find((item) => item.id === limit.warehouseId);
    return warehouse?.name ?? limit.warehouseCode;
  }
}
