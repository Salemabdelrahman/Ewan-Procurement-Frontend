import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { formatDate } from '@shared/utils/format-date';
import { lastResult } from '@shared/utils/last-result';
import { ProcurementGateway } from '../../application/procurement-gateway';
import { asUtc, ORDER_STATUS, OrderSummary } from '../../domain/procurement.model';

type Column = 'number' | 'supplier' | 'total' | 'status' | 'actions';

@Component({
  selector: 'app-orders-tab',
  imports: [Badge, Button, DataTable, DataTableCell, RouterLink, TranslocoPipe],
  templateUrl: './orders-tab.html',
  styleUrl: '../styles/tab.scss',
})
export class OrdersTab {
  private readonly gateway = inject(ProcurementGateway);

  protected readonly orders = rxResource({ stream: () => this.gateway.orders() });
  protected readonly rows = computed(() => (this.orders.hasValue() ? this.orders.value() : []));
  protected readonly statuses = ORDER_STATUS;
  protected readonly rowKey = (row: OrderSummary): string => row.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<Column, string>>): readonly ColumnDef<OrderSummary>[] => [
      { key: 'number', header: headers.number, wrap: true },
      { key: 'supplier', header: headers.supplier, wrap: true },
      {
        key: 'total',
        header: headers.total,
        value: (row) => `${row.total.toLocaleString('en')} ${row.currencyCode}`,
      },
      { key: 'status', header: headers.status },
      { key: 'actions', header: headers.actions, align: 'end', width: '8rem' },
    ],
  );

  protected date(iso: string): string {
    return formatDate(asUtc(iso));
  }
}
