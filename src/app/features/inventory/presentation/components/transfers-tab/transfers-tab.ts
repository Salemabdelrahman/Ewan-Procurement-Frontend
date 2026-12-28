import { Can } from '@core/auth/can-directive';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { Quantity } from '@shared/business/amounts/quantity/quantity';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { ToastService } from '@shared/ui/toast/toast-service';
import { Tone } from '@shared/models/tone';
import { lastResult } from '@shared/utils/last-result';
import { uuid } from '@shared/utils/uuid';
import { firstValueFrom, Observable } from 'rxjs';
import { InventoryGateway } from '../../../application/inventory-gateway';
import {
  StockTransfer,
  TransferAction,
  TransferStatusId,
} from '../../../domain/inventory-operations.model';
import { notifyFailure } from '../../notify-failure';
import { TransferDialog } from '../transfer-dialog/transfer-dialog';

type TransferColumn = 'route' | 'lines' | 'status' | 'actions';

const STATUS: Readonly<Record<TransferStatusId, { key: string; tone: Tone }>> = {
  1: { key: 'draft', tone: 'neutral' },
  2: { key: 'inTransit', tone: 'warning' },
  3: { key: 'received', tone: 'success' },
  4: { key: 'cancelled', tone: 'danger' },
};

@Component({
  selector: 'app-transfers-tab',
  imports: [Can, Badge, Button, DataTable, DataTableCell, Quantity, TranslocoPipe],
  templateUrl: './transfers-tab.html',
  styleUrl: '../../styles/tab.scss',
})
export class TransfersTab {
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
  protected readonly rows = computed(() =>
    this.queues.hasValue() ? this.queues.value().transfers : [],
  );
  protected readonly statuses = STATUS;
  protected readonly rowKey = (row: StockTransfer): string => row.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<TransferColumn, string>>): readonly ColumnDef<StockTransfer>[] => [
      { key: 'route', header: headers.route, wrap: true },
      { key: 'lines', header: headers.lines, wrap: true },
      { key: 'status', header: headers.status },
      { key: 'actions', header: headers.actions, align: 'end', width: '14rem' },
    ],
  );

  protected create(): void {
    this.dialogs.open<boolean>(TransferDialog, { disableClose: true }).closed.subscribe((saved) => {
      if (saved) {
        this.toast.success('inventory.transfer.saved');
        this.changed.emit();
      }
    });
  }

  protected async move(transfer: StockTransfer, action: TransferAction): Promise<void> {
    const confirmed = await this.dialogs.confirm({
      titleKey: `inventory.transfers.${action}`,
      messageKey: `inventory.transfers.${action}Message`,
      params: { source: transfer.sourceName, destination: transfer.destinationName },
      confirmKey: `inventory.transfers.${action}`,
      tone: action === 'cancel' ? 'warning' : undefined,
    });
    if (confirmed) {
      await this.run(
        transfer.id,
        () => this.gateway.moveTransfer(transfer.id, action, uuid()),
        `inventory.transfers.${action}Done`,
      );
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
