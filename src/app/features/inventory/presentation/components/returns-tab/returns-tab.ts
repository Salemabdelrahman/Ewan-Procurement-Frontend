import { Can } from '@core/auth/can-directive';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { Quantity } from '@shared/business/amounts/quantity/quantity';
import { Button } from '@shared/ui/button/button';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { ToastService } from '@shared/ui/toast/toast-service';
import { formatDateTime } from '@shared/utils/format-date';
import { lastResult } from '@shared/utils/last-result';
import { firstValueFrom, Observable } from 'rxjs';
import { InventoryGateway } from '../../../application/inventory-gateway';
import { PendingReturn, ReturnableLine } from '../../../domain/inventory-operations.model';
import { notifyFailure } from '../../notify-failure';
import { InspectDialog, InspectDialogData } from '../inspect-dialog/inspect-dialog';
import { ReturnDialog, ReturnDialogData } from '../return-dialog/return-dialog';

type ReturnableColumn = 'product' | 'warehouse' | 'issued' | 'returned' | 'date' | 'actions';
type PendingColumn = 'product' | 'warehouse' | 'quantity' | 'reason' | 'by' | 'actions';

@Component({
  selector: 'app-returns-tab',
  imports: [Can, Button, DataTable, DataTableCell, Quantity, TranslocoPipe],
  templateUrl: './returns-tab.html',
  styleUrl: '../../styles/tab.scss',
})
export class ReturnsTab {
  readonly version = input(0);
  readonly changed = output();

  private readonly gateway = inject(InventoryGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);

  protected readonly busyId = signal<string | null>(null);
  protected readonly queues = rxResource({
    params: () => this.version(),
    stream: () => this.gateway.queues(),
  });
  protected readonly pending = computed(() =>
    this.queues.hasValue() ? this.queues.value().returns : [],
  );
  protected readonly returnable = computed(() =>
    this.queues.hasValue() ? this.queues.value().returnable : [],
  );
  protected readonly dateTime = formatDateTime;
  protected readonly rowKey = (row: PendingReturn): string => row.id;
  protected readonly lineKey = (row: ReturnableLine): string => row.issueLineId;

  protected readonly pendingColumns = lastResult(
    (headers: Readonly<Record<PendingColumn, string>>): readonly ColumnDef<PendingReturn>[] => [
      { key: 'product', header: headers.product, wrap: true },
      { key: 'warehouse', header: headers.warehouse, value: (row) => row.warehouseName },
      { key: 'quantity', header: headers.quantity, align: 'end' },
      { key: 'reason', header: headers.reason, wrap: true },
      { key: 'by', header: headers.by },
      { key: 'actions', header: headers.actions, align: 'end', width: '12rem' },
    ],
  );
  protected readonly returnableColumns = lastResult(
    (headers: Readonly<Record<ReturnableColumn, string>>): readonly ColumnDef<ReturnableLine>[] => [
      { key: 'product', header: headers.product, wrap: true },
      { key: 'warehouse', header: headers.warehouse, value: (row) => row.warehouseName },
      { key: 'issued', header: headers.issued, align: 'end' },
      { key: 'returned', header: headers.returned, align: 'end' },
      { key: 'date', header: headers.date, value: (row) => formatDateTime(row.acknowledgedAt) },
      { key: 'actions', header: headers.actions, align: 'end', width: '9rem' },
    ],
  );

  protected giveBack(line: ReturnableLine): void {
    this.dialogs
      .open<boolean, ReturnDialogData>(ReturnDialog, {
        data: { line },
        disableClose: true,
        size: 'sm',
      })
      .closed.subscribe((saved) => this.done(saved, 'inventory.return.saved'));
  }

  protected inspect(item: PendingReturn): void {
    this.dialogs
      .open<boolean, InspectDialogData>(InspectDialog, {
        data: { item },
        disableClose: true,
        size: 'sm',
      })
      .closed.subscribe((saved) => this.done(saved, 'inventory.inspect.saved'));
  }

  protected async reject(item: PendingReturn): Promise<void> {
    const confirmed = await this.dialogs.confirm({
      titleKey: 'inventory.returns.reject',
      messageKey: 'inventory.returns.rejectMessage',
      params: { product: item.productName },
      confirmKey: 'inventory.returns.reject',
      tone: 'warning',
    });
    if (confirmed) {
      await this.run(
        item.id,
        () => this.gateway.reject('returns', item.id),
        'inventory.returns.rejected',
      );
    }
  }

  private done(saved: boolean | undefined, message: string): void {
    if (saved) {
      this.toast.success(message);
      this.changed.emit();
    }
  }

  private async run(id: string, action: () => Observable<void>, saved: string): Promise<void> {
    this.busyId.set(id);
    try {
      await firstValueFrom(action());
      this.toast.success(saved);
    } catch (error) {
      notifyFailure(this.toast, error);
    } finally {
      this.busyId.set(null);
      this.changed.emit();
    }
  }
}
