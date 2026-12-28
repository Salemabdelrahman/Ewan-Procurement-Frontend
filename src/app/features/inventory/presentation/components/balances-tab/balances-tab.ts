import { Can } from '@core/auth/can-directive';
import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { Quantity } from '@shared/business/amounts/quantity/quantity';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { FilterBar } from '@shared/ui/filter-bar/filter-bar';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { Paginator } from '@shared/ui/paginator/paginator';
import { SearchInput } from '@shared/ui/search-input/search-input';
import { ToastService } from '@shared/ui/toast/toast-service';
import { lastResult } from '@shared/utils/last-result';
import { InventoryGateway } from '../../../application/inventory-gateway';
import { CONDITION_KEYS, StockBalance } from '../../../domain/inventory.model';
import { CorrectionDialog, CorrectionDialogData } from '../correction-dialog/correction-dialog';
import { ReserveDialog, ReserveDialogData } from '../reserve-dialog/reserve-dialog';

type BalanceColumn =
  | 'product'
  | 'warehouse'
  | 'lot'
  | 'condition'
  | 'onHand'
  | 'reserved'
  | 'blocked'
  | 'available'
  | 'actions';

@Component({
  selector: 'app-balances-tab',
  imports: [
    Can,
    Badge,
    Button,
    DataTable,
    DataTableCell,
    FilterBar,
    Paginator,
    Quantity,
    SearchInput,
    Select,
    TranslocoPipe,
  ],
  templateUrl: './balances-tab.html',
  styleUrl: '../../styles/tab.scss',
})
export class BalancesTab {
  readonly version = input(0);
  readonly changed = output();

  private readonly gateway = inject(InventoryGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);

  protected readonly search = signal('');
  protected readonly warehouseId = signal<string | null>(null);
  protected readonly warehouseDraft = signal<string | null>(null);
  protected readonly availableOnly = signal(false);
  protected readonly availableDraft = signal<boolean | null>(null);
  protected readonly pageSize = signal(20);
  protected readonly page = linkedSignal({
    source: () => [this.search(), this.warehouseId(), this.availableOnly()],
    computation: () => 1,
  });

  protected readonly balances = rxResource({
    params: () => ({
      query: {
        search: this.search(),
        warehouseId: this.warehouseId(),
        availableOnly: this.availableOnly(),
        page: this.page(),
        pageSize: this.pageSize(),
      },
      version: this.version(),
    }),
    stream: ({ params }) => this.gateway.balances(params.query),
  });
  protected readonly warehouses = rxResource({ stream: () => this.gateway.warehouses() });
  protected readonly rows = computed(() =>
    this.balances.hasValue() ? this.balances.value().items : [],
  );
  protected readonly total = computed(() =>
    this.balances.hasValue() ? this.balances.value().totalCount : 0,
  );
  protected readonly warehouseOptions = computed((): readonly Option<string>[] =>
    (this.warehouses.hasValue() ? this.warehouses.value() : []).map((warehouse) => ({
      value: warehouse.id,
      label: warehouse.name,
      description: warehouse.code,
    })),
  );
  protected readonly availabilityOptions = lastResult(
    (label: string): readonly Option<boolean>[] => [{ value: true, label }],
  );
  protected readonly conditionKeys = CONDITION_KEYS;
  protected readonly rowKey = (row: StockBalance): string => row.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<BalanceColumn, string>>): readonly ColumnDef<StockBalance>[] => [
      { key: 'product', header: headers.product, wrap: true },
      { key: 'warehouse', header: headers.warehouse },
      { key: 'lot', header: headers.lot },
      { key: 'condition', header: headers.condition },
      { key: 'onHand', header: headers.onHand, align: 'end' },
      { key: 'reserved', header: headers.reserved, align: 'end' },
      { key: 'blocked', header: headers.blocked, align: 'end' },
      { key: 'available', header: headers.available, align: 'end' },
      { key: 'actions', header: headers.actions, align: 'end', width: '14rem' },
    ],
  );

  protected applyFilters(): void {
    this.warehouseId.set(this.warehouseDraft());
    this.availableOnly.set(this.availableDraft() === true);
  }

  protected clearFilters(): void {
    this.warehouseDraft.set(null);
    this.availableDraft.set(null);
    this.warehouseId.set(null);
    this.availableOnly.set(false);
    this.search.set('');
  }

  protected correct(balance: StockBalance, mode: CorrectionDialogData['mode']): void {
    this.dialogs
      .open<boolean, CorrectionDialogData>(CorrectionDialog, {
        data: { balance, mode },
        disableClose: true,
        size: 'sm',
      })
      .closed.subscribe((saved) => {
        if (saved) {
          this.toast.success(mode === 'count' ? 'inventory.count.saved' : 'inventory.adjust.saved');
          this.changed.emit();
        }
      });
  }

  protected reserve(balance: StockBalance): void {
    this.dialogs
      .open<boolean, ReserveDialogData>(ReserveDialog, {
        data: { balance },
        disableClose: true,
        size: 'sm',
      })
      .closed.subscribe((saved) => {
        if (saved) {
          this.toast.success('inventory.reserve.saved');
          this.changed.emit();
        }
      });
  }
}
