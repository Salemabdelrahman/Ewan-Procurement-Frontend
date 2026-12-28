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
import { formatDateTime } from '@shared/utils/format-date';
import { lastResult } from '@shared/utils/last-result';
import { uuid } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { InventoryGateway } from '../../../application/inventory-gateway';
import { REQUISITION_SOURCE, StockReservation } from '../../../domain/inventory.model';
import { notifyFailure } from '../../notify-failure';
import { IssueDialog, IssueDialogData } from '../issue-dialog/issue-dialog';

type ReservationColumn =
  'product' | 'warehouse' | 'source' | 'requested' | 'issued' | 'remaining' | 'date' | 'actions';

@Component({
  selector: 'app-reservations-tab',
  imports: [Can, Badge, Button, DataTable, DataTableCell, Quantity, TranslocoPipe],
  templateUrl: './reservations-tab.html',
  styleUrl: '../../styles/tab.scss',
})
export class ReservationsTab {
  readonly version = input(0);
  readonly changed = output();

  private readonly gateway = inject(InventoryGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);

  protected readonly busyId = signal<string | null>(null);
  protected readonly reservations = rxResource({
    params: () => this.version(),
    stream: () => this.gateway.reservations(),
  });
  protected readonly rows = computed(() =>
    this.reservations.hasValue() ? this.reservations.value() : [],
  );
  protected readonly requisitionSource = REQUISITION_SOURCE;
  protected readonly rowKey = (row: StockReservation): string => row.id;

  protected readonly columns = lastResult(
    (
      headers: Readonly<Record<ReservationColumn, string>>,
    ): readonly ColumnDef<StockReservation>[] => [
      { key: 'product', header: headers.product, wrap: true },
      { key: 'warehouse', header: headers.warehouse, value: (row) => row.warehouseCode },
      { key: 'source', header: headers.source },
      { key: 'requested', header: headers.requested, align: 'end' },
      { key: 'issued', header: headers.issued, align: 'end' },
      { key: 'remaining', header: headers.remaining, align: 'end' },
      { key: 'date', header: headers.date, value: (row) => formatDateTime(row.createdAt) },
      { key: 'actions', header: headers.actions, align: 'end', width: '12rem' },
    ],
  );

  protected issue(reservation: StockReservation): void {
    this.dialogs
      .open<boolean, IssueDialogData>(IssueDialog, {
        data: { reservation },
        disableClose: true,
        size: 'sm',
      })
      .closed.subscribe((saved) => {
        if (saved) {
          this.toast.success('inventory.issue.saved');
          this.changed.emit();
        }
      });
  }

  protected async release(reservation: StockReservation): Promise<void> {
    const confirmed = await this.dialogs.confirm({
      titleKey: 'inventory.reservations.releaseTitle',
      messageKey: 'inventory.reservations.releaseMessage',
      params: { quantity: reservation.remaining, product: reservation.productName },
      confirmKey: 'inventory.reservations.release',
      tone: 'warning',
    });
    if (!confirmed) {
      return;
    }
    this.busyId.set(reservation.id);
    try {
      await firstValueFrom(this.gateway.release(reservation.id, reservation.remaining, uuid()));
      this.toast.success('inventory.reservations.released');
      this.changed.emit();
    } catch (error) {
      notifyFailure(this.toast, error);
    } finally {
      this.busyId.set(null);
    }
  }
}
