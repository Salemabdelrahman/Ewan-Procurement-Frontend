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
import { ReceivingGateway } from '../../application/receiving-gateway';
import { asUtc, RECEIPT_STATUS, ReceiptSummary } from '../../domain/receiving.model';

type Column = 'number' | 'supplier' | 'warehouse' | 'quantities' | 'status' | 'actions';

@Component({
  selector: 'app-receipts-tab',
  imports: [Badge, Button, DataTable, DataTableCell, RouterLink, TranslocoPipe],
  templateUrl: './receipts-tab.html',
  styleUrl: '../styles/tab.scss',
})
export class ReceiptsTab {
  private readonly gateway = inject(ReceivingGateway);

  protected readonly data = rxResource({ stream: () => this.gateway.operations() });
  protected readonly rows = computed(() =>
    this.data.hasValue() ? this.data.value().receipts : [],
  );
  protected readonly statuses = RECEIPT_STATUS;
  protected readonly rowKey = (row: ReceiptSummary): string => row.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<Column, string>>): readonly ColumnDef<ReceiptSummary>[] => [
      { key: 'number', header: headers.number, wrap: true },
      { key: 'supplier', header: headers.supplier, wrap: true },
      { key: 'warehouse', header: headers.warehouse, value: (row) => row.warehouseName },
      { key: 'quantities', header: headers.quantities, wrap: true },
      { key: 'status', header: headers.status },
      { key: 'actions', header: headers.actions, align: 'end', width: '8rem' },
    ],
  );

  protected date(iso: string): string {
    return formatDate(asUtc(iso));
  }
}
