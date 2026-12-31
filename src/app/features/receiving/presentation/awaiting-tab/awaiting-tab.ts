import { Can } from '@core/auth/can-directive';
import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '@shared/ui/button/button';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { ToastService } from '@shared/ui/toast/toast-service';
import { formatDate } from '@shared/utils/format-date';
import { lastResult } from '@shared/utils/last-result';
import { ReceivingGateway } from '../../application/receiving-gateway';
import { asUtc, ReceivableOrder, ServiceLine } from '../../domain/receiving.model';
import { ReceiptDialog } from '../receipt-dialog/receipt-dialog';
import { ServiceDialog } from '../service-dialog/service-dialog';

type OrderColumn = 'number' | 'supplier' | 'products' | 'required' | 'actions';
type ServiceColumn = 'number' | 'supplier' | 'service' | 'amount' | 'actions';

@Component({
  selector: 'app-awaiting-tab',
  imports: [Can, Button, DataTable, DataTableCell, TranslocoPipe],
  templateUrl: './awaiting-tab.html',
  styleUrl: '../styles/tab.scss',
})
export class AwaitingTab {
  private readonly gateway = inject(ReceivingGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly data = rxResource({ stream: () => this.gateway.operations() });
  protected readonly orders = computed(() =>
    this.data.hasValue() ? this.data.value().receivableOrders : [],
  );
  protected readonly services = computed(() =>
    this.data.hasValue() ? this.data.value().serviceLines : [],
  );
  protected readonly orderKey = (row: ReceivableOrder): string => row.id;
  protected readonly serviceKey = (row: ServiceLine): string => row.purchaseOrderLineId;

  protected readonly orderColumns = lastResult(
    (headers: Readonly<Record<OrderColumn, string>>): readonly ColumnDef<ReceivableOrder>[] => [
      { key: 'number', header: headers.number },
      { key: 'supplier', header: headers.supplier, wrap: true },
      { key: 'products', header: headers.products, wrap: true },
      {
        key: 'required',
        header: headers.required,
        value: (row) =>
          formatDate(asUtc(row.lines.map((line) => line.requiredByUtc).sort()[0] ?? '')),
      },
      { key: 'actions', header: headers.actions, align: 'end', width: '10rem' },
    ],
  );

  protected readonly serviceColumns = lastResult(
    (headers: Readonly<Record<ServiceColumn, string>>): readonly ColumnDef<ServiceLine>[] => [
      { key: 'number', header: headers.number },
      { key: 'supplier', header: headers.supplier, wrap: true, value: (row) => row.supplierName },
      { key: 'service', header: headers.service, wrap: true, value: (row) => row.productName },
      {
        key: 'amount',
        header: headers.amount,
        value: (row) => `${row.remainingAmount.toLocaleString('en')} ${row.currencyCode}`,
      },
      { key: 'actions', header: headers.actions, align: 'end', width: '10rem' },
    ],
  );

  protected receive(order: ReceivableOrder): void {
    const warehouses = this.data.hasValue() ? this.data.value().warehouses : [];
    this.dialogs
      .open<string>(ReceiptDialog, { data: { order, warehouses }, size: 'lg', disableClose: true })
      .closed.subscribe((id) => {
        if (id) {
          this.toast.success('receiving.toast.received');
          void this.router.navigate(['/receiving/receipts', id]);
        }
      });
  }

  protected accept(line: ServiceLine): void {
    this.dialogs
      .open<boolean>(ServiceDialog, { data: { line }, size: 'sm', disableClose: true })
      .closed.subscribe((saved) => {
        if (saved) {
          this.toast.success('receiving.toast.accepted');
          this.data.reload();
        }
      });
  }
}
