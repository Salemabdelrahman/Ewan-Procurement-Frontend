import { Can } from '@core/auth/can-directive';
import { Component, computed, inject } from '@angular/core';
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
import { FinanceGateway } from '../../application/finance-gateway';
import { asUtc, money, PAYMENT_STATUS, PaymentItem, PaymentStep } from '../../domain/finance.model';
import { actionRunner } from '../run-action';

type Column = 'invoice' | 'supplier' | 'amount' | 'status' | 'actions';

@Component({
  selector: 'app-payments-tab',
  imports: [Can, Badge, Button, DataTable, DataTableCell, TranslocoPipe],
  templateUrl: './payments-tab.html',
  styleUrl: '../styles/tab.scss',
})
export class PaymentsTab {
  private readonly gateway = inject(FinanceGateway);
  private readonly dialogs = inject(DialogService);

  protected readonly data = rxResource({ stream: () => this.gateway.operations() });
  protected readonly rows = computed(() =>
    this.data.hasValue() ? this.data.value().payments : [],
  );
  protected readonly statuses = PAYMENT_STATUS;
  protected readonly rowKey = (row: PaymentItem): string => row.id;
  private readonly runner = actionRunner(inject(ToastService), () => this.data.reload());
  protected readonly busy = this.runner.busy;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<Column, string>>): readonly ColumnDef<PaymentItem>[] => [
      { key: 'invoice', header: headers.invoice, wrap: true },
      { key: 'supplier', header: headers.supplier, wrap: true },
      {
        key: 'amount',
        header: headers.amount,
        value: (row) => money(row.amount, row.currencyCode),
      },
      { key: 'status', header: headers.status, wrap: true },
      { key: 'actions', header: headers.actions, align: 'end', width: '14rem' },
    ],
  );

  protected date(iso: string): string {
    return formatDate(asUtc(iso));
  }

  protected move(payment: PaymentItem, step: PaymentStep): Promise<void> {
    return this.runner.run(
      this.gateway.movePayment(payment.id, step),
      `finance.toast.payment.${step}`,
    );
  }

  protected async confirm(payment: PaymentItem): Promise<void> {
    const reference = await this.dialogs.askReason({
      titleKey: 'finance.payments.confirm',
      labelKey: 'finance.fields.bankReference',
      confirmKey: 'finance.payments.confirm',
    });
    if (reference) {
      await this.runner.run(
        this.gateway.confirmPayment(payment.id, reference),
        'finance.toast.payment.confirm',
      );
    }
  }

  protected async fail(payment: PaymentItem): Promise<void> {
    const reason = await this.dialogs.askReason({
      titleKey: 'finance.payments.fail',
      labelKey: 'finance.fields.reason',
      confirmKey: 'finance.payments.fail',
      tone: 'danger',
    });
    if (reason) {
      await this.runner.run(
        this.gateway.failPayment(payment.id, reason),
        'finance.toast.payment.fail',
      );
    }
  }
}
