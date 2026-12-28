import { Can } from '@core/auth/can-directive';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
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
import { firstValueFrom, Observable } from 'rxjs';
import { ReceivingGateway } from '../../application/receiving-gateway';
import {
  asUtc,
  RETURN_STATUS,
  ReturnableLine,
  SupplierReturnItem,
} from '../../domain/receiving.model';
import { notifyFailure } from '../notify-failure';
import { ReturnDialog } from '../return-dialog/return-dialog';

type LineColumn = 'number' | 'product' | 'supplier' | 'quantity' | 'reason' | 'actions';
type ReturnColumn = 'number' | 'product' | 'supplier' | 'quantity' | 'status' | 'actions';

@Component({
  selector: 'app-returns-tab',
  imports: [Can, Badge, Button, DataTable, DataTableCell, TranslocoPipe],
  templateUrl: './returns-tab.html',
  styleUrl: '../styles/tab.scss',
})
export class ReturnsTab {
  private readonly gateway = inject(ReceivingGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);

  protected readonly data = rxResource({ stream: () => this.gateway.operations() });
  protected readonly lines = computed(() =>
    this.data.hasValue() ? this.data.value().returnableLines : [],
  );
  protected readonly returns = computed(() =>
    this.data.hasValue() ? this.data.value().supplierReturns : [],
  );
  protected readonly busy = signal(false);
  protected readonly statuses = RETURN_STATUS;
  protected readonly lineKey = (row: ReturnableLine): string => row.goodsReceiptLineId;
  protected readonly returnKey = (row: SupplierReturnItem): string => row.id;

  protected readonly lineColumns = lastResult(
    (headers: Readonly<Record<LineColumn, string>>): readonly ColumnDef<ReturnableLine>[] => [
      { key: 'number', header: headers.number },
      { key: 'product', header: headers.product, wrap: true, value: (row) => row.productName },
      { key: 'supplier', header: headers.supplier, wrap: true, value: (row) => row.supplierName },
      { key: 'quantity', header: headers.quantity, value: (row) => row.returnableQuantity },
      { key: 'reason', header: headers.reason, wrap: true, value: (row) => row.defectReason ?? '' },
      { key: 'actions', header: headers.actions, align: 'end', width: '10rem' },
    ],
  );

  protected readonly returnColumns = lastResult(
    (headers: Readonly<Record<ReturnColumn, string>>): readonly ColumnDef<SupplierReturnItem>[] => [
      { key: 'number', header: headers.number, wrap: true },
      { key: 'product', header: headers.product, wrap: true },
      { key: 'supplier', header: headers.supplier, wrap: true, value: (row) => row.supplierName },
      { key: 'quantity', header: headers.quantity, value: (row) => row.quantity },
      { key: 'status', header: headers.status },
      { key: 'actions', header: headers.actions, align: 'end', width: '10rem' },
    ],
  );

  protected date(iso: string): string {
    return formatDate(asUtc(iso));
  }

  protected create(line: ReturnableLine): void {
    this.dialogs
      .open<boolean>(ReturnDialog, { data: { line }, size: 'sm', disableClose: true })
      .closed.subscribe((saved) => {
        if (saved) {
          this.toast.success('receiving.toast.returnCreated');
          this.data.reload();
        }
      });
  }

  protected approve(item: SupplierReturnItem): Promise<void> {
    return this.run(this.gateway.approveReturn(item.id), 'receiving.toast.returnApproved');
  }

  protected ship(item: SupplierReturnItem): Promise<void> {
    return this.run(this.gateway.dispatchReturn(item.id), 'receiving.toast.returnDispatched');
  }

  private async run(action: Observable<void>, message: string): Promise<void> {
    this.busy.set(true);
    try {
      await firstValueFrom(action);
      this.toast.success(message);
    } catch (error) {
      notifyFailure(this.toast, error);
    } finally {
      this.busy.set(false);
      this.data.reload();
    }
  }
}
