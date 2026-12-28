import { Can } from '@core/auth/can-directive';
import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { ToastService } from '@shared/ui/toast/toast-service';
import { formatDate } from '@shared/utils/format-date';
import { lastResult } from '@shared/utils/last-result';
import { FinanceGateway } from '../../application/finance-gateway';
import { asUtc, INVOICE_STATUS, InvoiceSummary, money } from '../../domain/finance.model';
import { InvoiceDialog } from '../invoice-dialog/invoice-dialog';

type Column = 'number' | 'supplier' | 'total' | 'outstanding' | 'due' | 'status' | 'actions';

@Component({
  selector: 'app-invoices-tab',
  imports: [Can, Badge, Button, DataTable, DataTableCell, RouterLink, TranslocoPipe],
  templateUrl: './invoices-tab.html',
  styleUrl: '../styles/tab.scss',
})
export class InvoicesTab {
  private readonly gateway = inject(FinanceGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly data = rxResource({ stream: () => this.gateway.operations() });
  protected readonly rows = computed(() =>
    this.data.hasValue() ? this.data.value().invoices : [],
  );
  protected readonly statuses = INVOICE_STATUS;
  protected readonly rowKey = (row: InvoiceSummary): string => row.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<Column, string>>): readonly ColumnDef<InvoiceSummary>[] => [
      { key: 'number', header: headers.number },
      { key: 'supplier', header: headers.supplier, wrap: true },
      { key: 'total', header: headers.total, value: (row) => money(row.total, row.currencyCode) },
      {
        key: 'outstanding',
        header: headers.outstanding,
        value: (row) => money(row.outstandingAmount, row.currencyCode),
      },
      { key: 'due', header: headers.due, value: (row) => formatDate(asUtc(row.dueDateUtc)) },
      { key: 'status', header: headers.status },
      { key: 'actions', header: headers.actions, align: 'end', width: '8rem' },
    ],
  );

  protected register(): void {
    const orders = this.data.hasValue() ? this.data.value().invoiceableOrders : [];
    this.dialogs
      .open<string>(InvoiceDialog, { data: { orders }, size: 'lg', disableClose: true })
      .closed.subscribe((id) => {
        if (id) {
          this.toast.success('finance.toast.registered');
          void this.router.navigate(['/finance/invoices', id]);
        }
      });
  }
}
