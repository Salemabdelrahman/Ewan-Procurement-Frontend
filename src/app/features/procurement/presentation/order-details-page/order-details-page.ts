import { Can } from '@core/auth/can-directive';
import { Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { WorkflowGateway } from '@shared/business/workflow/workflow-gateway';
import { WorkflowProgressTimeline } from '@shared/business/workflow/workflow-progress-timeline/workflow-progress-timeline';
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
import { firstValueFrom, Observable } from 'rxjs';
import { ProcurementGateway } from '../../application/procurement-gateway';
import { asUtc, ORDER_STATUS, OrderDetails, OrderLine } from '../../domain/procurement.model';
import { notifyFailure } from '../notify-failure';
import { ReviseDialog } from '../revise-dialog/revise-dialog';

type Column = 'product' | 'quantity' | 'price' | 'tax' | 'total' | 'required' | 'accepted';

@Component({
  selector: 'app-order-details-page',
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
    WorkflowProgressTimeline,
  ],
  templateUrl: './order-details-page.html',
  styleUrl: '../styles/details.scss',
})
export class OrderDetailsPage {
  readonly id = input.required<string>();

  private readonly gateway = inject(ProcurementGateway);
  private readonly workflow = inject(WorkflowGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);

  protected readonly statuses = ORDER_STATUS;
  protected readonly busy = signal(false);
  protected readonly order = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.gateway.order(params),
  });
  protected readonly progress = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.workflow.progress(params),
  });
  protected readonly steps = computed(() =>
    this.progress.hasValue() ? this.progress.value() : [],
  );
  protected readonly lines = computed(() =>
    this.order.hasValue() ? this.order.value().lines : [],
  );
  protected readonly rowKey = (row: OrderLine): string => row.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<Column, string>>): readonly ColumnDef<OrderLine>[] => [
      {
        key: 'product',
        header: headers.product,
        wrap: true,
        value: (row) =>
          `${row.productName} (${row.allocations.map((item) => item.requisitionNumber).join('، ')})`,
      },
      {
        key: 'quantity',
        header: headers.quantity,
        value: (row) => `${row.orderedQuantity} ${row.uomName}`,
      },
      { key: 'price', header: headers.price, value: (row) => row.unitPrice.toLocaleString('en') },
      { key: 'tax', header: headers.tax, value: (row) => `${row.taxRate}%` },
      { key: 'total', header: headers.total, value: (row) => row.total.toLocaleString('en') },
      {
        key: 'required',
        header: headers.required,
        value: (row) => formatDate(asUtc(row.requiredByUtc)),
      },
      { key: 'accepted', header: headers.accepted, value: (row) => row.acceptedQuantity },
    ],
  );

  protected date(iso: string): string {
    return formatDateTime(asUtc(iso));
  }

  protected submit(details: OrderDetails): Promise<void> {
    return this.run(
      this.gateway.submitOrder(details.id, details.revisionNumber),
      'procurement.toast.submitted',
    );
  }

  protected send(details: OrderDetails): Promise<void> {
    return this.run(
      this.gateway.sendOrder(details.id, details.revisionNumber),
      'procurement.toast.orderSent',
    );
  }

  protected async cancel(details: OrderDetails): Promise<void> {
    const reason = await this.dialogs.askReason({
      titleKey: 'procurement.order.cancel',
      messageKey: 'procurement.order.cancelMessage',
      params: { number: details.number },
      confirmKey: 'procurement.order.cancel',
      tone: 'danger',
    });
    if (reason) {
      await this.run(
        this.gateway.cancelOrder(details.id, details.revisionNumber, reason),
        'procurement.toast.orderCancelled',
      );
    }
  }

  protected revise(details: OrderDetails): void {
    this.dialogs
      .open<boolean>(ReviseDialog, { data: { order: details }, size: 'lg', disableClose: true })
      .closed.subscribe((saved) => {
        if (saved) {
          this.toast.success('procurement.toast.revised');
          this.reload();
        }
      });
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
      this.reload();
    }
  }

  private reload(): void {
    this.order.reload();
    this.progress.reload();
  }
}
