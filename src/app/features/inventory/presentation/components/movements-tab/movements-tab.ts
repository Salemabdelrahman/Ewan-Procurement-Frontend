import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { Quantity } from '@shared/business/amounts/quantity/quantity';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { FilterBar } from '@shared/ui/filter-bar/filter-bar';
import { saveBlob } from '@shared/ui/files/file.model';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { Paginator } from '@shared/ui/paginator/paginator';
import { ToastService } from '@shared/ui/toast/toast-service';
import { formatDateTime } from '@shared/utils/format-date';
import { lastResult } from '@shared/utils/last-result';
import { firstValueFrom } from 'rxjs';
import { InventoryGateway } from '../../../application/inventory-gateway';
import {
  MOVEMENT_KEYS,
  MovementTypeId,
  MovementTypeKey,
  StockMovement,
} from '../../../domain/inventory.model';
import { notifyFailure } from '../../notify-failure';

type MovementColumn = 'date' | 'type' | 'product' | 'warehouse' | 'onHand' | 'reserved' | 'blocked';

@Component({
  selector: 'app-movements-tab',
  imports: [
    Badge,
    Button,
    DataTable,
    DataTableCell,
    FilterBar,
    Paginator,
    Quantity,
    Select,
    TranslocoPipe,
  ],
  templateUrl: './movements-tab.html',
  styleUrl: '../../styles/tab.scss',
})
export class MovementsTab {
  readonly version = input(0);

  private readonly gateway = inject(InventoryGateway);
  private readonly toast = inject(ToastService);

  protected readonly warehouseId = signal<string | null>(null);
  protected readonly warehouseDraft = signal<string | null>(null);
  protected readonly type = signal<MovementTypeId | null>(null);
  protected readonly typeDraft = signal<MovementTypeId | null>(null);
  protected readonly pageSize = signal(20);
  protected readonly page = linkedSignal({
    source: () => [this.warehouseId(), this.type()],
    computation: () => 1,
  });
  protected readonly exporting = signal(false);

  private readonly query = computed(() => ({
    warehouseId: this.warehouseId(),
    type: this.type(),
    page: this.page(),
    pageSize: this.pageSize(),
  }));
  protected readonly movements = rxResource({
    params: () => ({ query: this.query(), version: this.version() }),
    stream: ({ params }) => this.gateway.movements(params.query),
  });
  protected readonly warehouses = rxResource({ stream: () => this.gateway.warehouses() });
  protected readonly rows = computed(() =>
    this.movements.hasValue() ? this.movements.value().items : [],
  );
  protected readonly total = computed(() =>
    this.movements.hasValue() ? this.movements.value().totalCount : 0,
  );
  protected readonly warehouseOptions = computed((): readonly Option<string>[] =>
    (this.warehouses.hasValue() ? this.warehouses.value() : []).map((warehouse) => ({
      value: warehouse.id,
      label: warehouse.name,
      description: warehouse.code,
    })),
  );
  protected readonly typeOptions = lastResult(
    (labels: Readonly<Record<MovementTypeKey, string>>): readonly Option<MovementTypeId>[] =>
      Object.entries(MOVEMENT_KEYS).map(([id, key]) => ({
        value: Number(id) as MovementTypeId,
        label: labels[key],
      })),
  );
  protected readonly typeKeys = MOVEMENT_KEYS;
  protected readonly rowKey = (row: StockMovement): string => row.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<MovementColumn, string>>): readonly ColumnDef<StockMovement>[] => [
      { key: 'date', header: headers.date, value: (row) => formatDateTime(row.occurredAt) },
      { key: 'type', header: headers.type },
      { key: 'product', header: headers.product, wrap: true },
      { key: 'warehouse', header: headers.warehouse, value: (row) => row.warehouseCode },
      { key: 'onHand', header: headers.onHand, align: 'end' },
      { key: 'reserved', header: headers.reserved, align: 'end' },
      { key: 'blocked', header: headers.blocked, align: 'end' },
    ],
  );

  protected applyFilters(): void {
    this.warehouseId.set(this.warehouseDraft());
    this.type.set(this.typeDraft());
  }

  protected clearFilters(): void {
    this.warehouseDraft.set(null);
    this.typeDraft.set(null);
    this.warehouseId.set(null);
    this.type.set(null);
  }

  protected async exportCsv(): Promise<void> {
    this.exporting.set(true);
    try {
      const blob = await firstValueFrom(this.gateway.exportMovements(this.query()));
      saveBlob(blob, 'inventory-movements.csv');
    } catch (error) {
      notifyFailure(this.toast, error);
    } finally {
      this.exporting.set(false);
    }
  }
}
