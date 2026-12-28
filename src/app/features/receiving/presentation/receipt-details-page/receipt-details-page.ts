import { Can } from '@core/auth/can-directive';
import { Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { DataTable } from '@shared/ui/data-table/data-table';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { KeyValue } from '@shared/ui/key-value/key-value';
import { KeyValueList } from '@shared/ui/key-value/key-value-list/key-value-list';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { ErrorState } from '@shared/ui/state/error-state/error-state';
import { ToastService } from '@shared/ui/toast/toast-service';
import { formatDate, formatDateTime } from '@shared/utils/format-date';
import { lastResult } from '@shared/utils/last-result';
import { uuid } from '@shared/utils/uuid';
import { firstValueFrom, Observable } from 'rxjs';
import { ReceivingGateway } from '../../application/receiving-gateway';
import { asUtc, RECEIPT_STATUS, ReceiptDetails, ReceiptLine } from '../../domain/receiving.model';
import { InspectDialog } from '../inspect-dialog/inspect-dialog';
import { notifyFailure } from '../notify-failure';

type Column =
  | 'product'
  | 'received'
  | 'accepted'
  | 'rejected'
  | 'held'
  | 'location'
  | 'tracking'
  | 'inspection';

@Component({
  selector: 'app-receipt-details-page',
  imports: [
    Can,
    Alert,
    Badge,
    Button,
    Card,
    DataTable,
    ErrorState,
    KeyValue,
    KeyValueList,
    PageHeader,
    RouterLink,
    Skeleton,
    TranslocoPipe,
  ],
  templateUrl: './receipt-details-page.html',
  styleUrl: '../styles/details.scss',
})
export class ReceiptDetailsPage {
  readonly id = input.required<string>();

  private readonly gateway = inject(ReceivingGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);
  private readonly operationKey = uuid();

  protected readonly statuses = RECEIPT_STATUS;
  protected readonly busy = signal(false);
  protected readonly receipt = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.gateway.receipt(params),
  });
  protected readonly lines = computed(() =>
    this.receipt.hasValue() ? this.receipt.value().lines : [],
  );
  protected readonly rowKey = (row: ReceiptLine): string => row.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<Column, string>>): readonly ColumnDef<ReceiptLine>[] => [
      { key: 'product', header: headers.product, wrap: true, value: (row) => row.productName },
      {
        key: 'received',
        header: headers.received,
        value: (row) => `${row.receivedQuantity} ${row.uomName}`,
      },
      { key: 'accepted', header: headers.accepted, value: (row) => row.acceptedQuantity },
      { key: 'rejected', header: headers.rejected, value: (row) => row.rejectedQuantity },
      { key: 'held', header: headers.held, value: (row) => row.heldQuantity },
      { key: 'location', header: headers.location, value: (row) => row.locationName ?? '—' },
      { key: 'tracking', header: headers.tracking, wrap: true, value: (row) => tracking(row) },
      {
        key: 'inspection',
        header: headers.inspection,
        wrap: true,
        value: (row) => [row.inspectorName, row.defectReason].filter(Boolean).join(' — ') || '—',
      },
    ],
  );

  protected date(iso: string): string {
    return formatDateTime(asUtc(iso));
  }

  protected submit(details: ReceiptDetails): Promise<void> {
    return this.run(this.gateway.submitForInspection(details.id), 'receiving.toast.submitted');
  }

  protected inspect(details: ReceiptDetails): void {
    this.dialogs
      .open<boolean>(InspectDialog, { data: { receipt: details }, size: 'lg', disableClose: true })
      .closed.subscribe((saved) => {
        if (saved) {
          this.toast.success('receiving.toast.inspected');
          this.receipt.reload();
        }
      });
  }

  protected async post(details: ReceiptDetails): Promise<void> {
    const confirmed = await this.dialogs.confirm({
      titleKey: 'receiving.receipt.post',
      messageKey: 'receiving.receipt.postMessage',
      params: { number: details.number },
      confirmKey: 'receiving.receipt.post',
    });
    if (confirmed) {
      await this.run(this.gateway.post(details.id, this.operationKey), 'receiving.toast.posted');
    }
  }

  protected async cancel(details: ReceiptDetails): Promise<void> {
    const confirmed = await this.dialogs.confirm({
      titleKey: 'receiving.receipt.cancel',
      messageKey: 'receiving.receipt.cancelMessage',
      params: { number: details.number },
      confirmKey: 'receiving.receipt.cancel',
      tone: 'danger',
    });
    if (confirmed) {
      await this.run(this.gateway.cancel(details.id), 'receiving.toast.cancelled');
    }
  }

  protected print(): void {
    window.print();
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
      this.receipt.reload();
    }
  }
}

function tracking(row: ReceiptLine): string {
  const parts = [
    row.lotNumber,
    row.expiresAtUtc ? formatDate(asUtc(row.expiresAtUtc)) : null,
    row.serialNumbers.join('، '),
  ].filter(Boolean);
  return parts.join(' — ') || '—';
}
