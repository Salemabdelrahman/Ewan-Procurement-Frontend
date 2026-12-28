import { Can } from '@core/auth/can-directive';
import { Component, computed, inject, input } from '@angular/core';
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
import { formatDate } from '@shared/utils/format-date';
import { lastResult } from '@shared/utils/last-result';
import { uuid } from '@shared/utils/uuid';
import { FinanceGateway } from '../../application/finance-gateway';
import {
  asUtc,
  INVOICE_STATUS,
  InvoiceDetails,
  InvoiceLine,
  money,
} from '../../domain/finance.model';
import { CreditDialog } from '../credit-dialog/credit-dialog';
import { PaymentDialog } from '../payment-dialog/payment-dialog';
import { actionRunner } from '../run-action';

type Column = 'product' | 'order' | 'quantity' | 'accepted' | 'price' | 'ordered' | 'tax' | 'total';

@Component({
  selector: 'app-invoice-details-page',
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
  templateUrl: './invoice-details-page.html',
  styleUrl: '../styles/details.scss',
})
export class InvoiceDetailsPage {
  readonly id = input.required<string>();

  private readonly gateway = inject(FinanceGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);
  private readonly postingKey = uuid();

  protected readonly statuses = INVOICE_STATUS;
  protected readonly amount = money;
  protected readonly invoice = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.gateway.invoice(params),
  });
  private readonly runner = actionRunner(this.toast, () => this.invoice.reload());
  protected readonly busy = this.runner.busy;
  protected readonly lines = computed(() =>
    this.invoice.hasValue() ? this.invoice.value().lines : [],
  );
  protected readonly exceptions = computed(() =>
    this.invoice.hasValue()
      ? this.invoice.value().exceptions.map((item) => ({
          code: item.code,
          line: this.lines().find((line) => line.id === item.lineId)?.description ?? '',
        }))
      : [],
  );
  protected readonly rowKey = (row: InvoiceLine): string => row.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<Column, string>>): readonly ColumnDef<InvoiceLine>[] => [
      { key: 'product', header: headers.product, wrap: true, value: (row) => row.description },
      { key: 'order', header: headers.order, value: (row) => row.purchaseOrderNumber },
      { key: 'quantity', header: headers.quantity, value: (row) => row.quantity },
      { key: 'accepted', header: headers.accepted, value: (row) => row.acceptedQuantity },
      { key: 'price', header: headers.price, value: (row) => row.unitPrice.toLocaleString('en') },
      {
        key: 'ordered',
        header: headers.ordered,
        value: (row) => row.orderedUnitPrice.toLocaleString('en'),
      },
      { key: 'tax', header: headers.tax, value: (row) => `${row.taxRate}%` },
      { key: 'total', header: headers.total, value: (row) => row.total.toLocaleString('en') },
    ],
  );

  protected date(iso: string): string {
    return formatDate(asUtc(iso));
  }

  protected match(details: InvoiceDetails): Promise<void> {
    return this.runner.run(this.gateway.match(details.id), 'finance.toast.matched');
  }

  protected async override(details: InvoiceDetails): Promise<void> {
    const reason = await this.dialogs.askReason({
      titleKey: 'finance.invoice.override',
      messageKey: 'finance.invoice.overrideMessage',
      labelKey: 'finance.fields.reason',
      confirmKey: 'finance.invoice.override',
      tone: 'warning',
    });
    if (reason) {
      await this.runner.run(
        this.gateway.overrideMatch(details.id, reason),
        'finance.toast.overridden',
      );
    }
  }

  protected async cancel(details: InvoiceDetails): Promise<void> {
    const confirmed = await this.dialogs.confirm({
      titleKey: 'finance.invoice.cancel',
      messageKey: 'finance.invoice.cancelMessage',
      params: { number: details.number },
      confirmKey: 'finance.invoice.cancel',
      tone: 'danger',
    });
    if (confirmed) {
      await this.runner.run(this.gateway.cancelInvoice(details.id), 'finance.toast.cancelled');
    }
  }

  protected post(details: InvoiceDetails): Promise<void> {
    return this.runner.run(
      this.gateway.postInvoice(details.id, this.postingKey),
      'finance.toast.postingCreated',
    );
  }

  protected pay(details: InvoiceDetails): void {
    this.open(PaymentDialog, details, 'finance.toast.paymentRequested');
  }

  protected credit(details: InvoiceDetails): void {
    this.open(CreditDialog, details, 'finance.toast.creditRequested');
  }

  private open(
    dialog: typeof PaymentDialog | typeof CreditDialog,
    invoice: InvoiceDetails,
    message: string,
  ): void {
    this.dialogs
      .open<boolean>(dialog, { data: { invoice }, size: 'sm', disableClose: true })
      .closed.subscribe((saved) => {
        if (saved) {
          this.toast.success(message);
          this.invoice.reload();
        }
      });
  }
}
