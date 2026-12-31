import { Can } from '@core/auth/can-directive';
import { Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Quantity } from '@shared/business/amounts/quantity/quantity';
import { WorkflowGateway } from '@shared/business/workflow/workflow-gateway';
import { WorkflowProgressTimeline } from '@shared/business/workflow/workflow-progress-timeline/workflow-progress-timeline';
import { Alert } from '@shared/ui/alert/alert';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { KeyValue } from '@shared/ui/key-value/key-value';
import { KeyValueList } from '@shared/ui/key-value/key-value-list/key-value-list';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { ErrorState } from '@shared/ui/state/error-state/error-state';
import { ToastService } from '@shared/ui/toast/toast-service';
import { formatDate, formatDateTime } from '@shared/utils/format-date';
import { firstValueFrom, Observable } from 'rxjs';
import { ProcurementGateway } from '../../application/procurement-gateway';
import { asUtc, Quotation, RFQ_STATUS, RfqDetails } from '../../domain/procurement.model';
import { AwardDialog } from '../award-dialog/award-dialog';
import { notifyFailure } from '../notify-failure';
import { OrderDialog } from '../order-dialog/order-dialog';
import { QuotationDialog } from '../quotation-dialog/quotation-dialog';

@Component({
  selector: 'app-rfq-details-page',
  imports: [
    Can,
    Alert,
    Badge,
    Button,
    Card,
    ErrorState,
    KeyValue,
    KeyValueList,
    PageHeader,
    Quantity,
    RouterLink,
    Skeleton,
    TranslocoPipe,
    WorkflowProgressTimeline,
  ],
  templateUrl: './rfq-details-page.html',
  styleUrl: '../styles/details.scss',
})
export class RfqDetailsPage {
  readonly id = input.required<string>();

  private readonly gateway = inject(ProcurementGateway);
  private readonly workflow = inject(WorkflowGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly statuses = RFQ_STATUS;
  protected readonly busy = signal(false);
  protected readonly rfq = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.gateway.rfq(params),
  });
  protected readonly progress = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.workflow.progress(params),
  });
  protected readonly steps = computed(() =>
    this.progress.hasValue() ? this.progress.value() : [],
  );

  protected date(iso: string): string {
    return formatDate(asUtc(iso));
  }

  protected dateTime(iso: string): string {
    return formatDateTime(asUtc(iso));
  }

  protected price(quotation: Quotation, lineId: string): string {
    const line = quotation.lines.find((item) => item.rfqLineId === lineId);
    return line ? line.unitPrice.toLocaleString('en') : '—';
  }

  protected send(details: RfqDetails): Promise<void> {
    return this.run(this.gateway.sendRfq(details.id), 'procurement.toast.rfqSent');
  }

  protected async cancel(details: RfqDetails): Promise<void> {
    const confirmed = await this.dialogs.confirm({
      titleKey: 'procurement.rfq.cancel',
      messageKey: 'procurement.rfq.cancelMessage',
      params: { number: details.number },
      confirmKey: 'procurement.rfq.cancel',
      tone: 'danger',
    });
    if (confirmed) {
      await this.run(this.gateway.cancelRfq(details.id), 'procurement.toast.rfqCancelled');
    }
  }

  protected quote(details: RfqDetails): void {
    this.dialogs
      .open<boolean>(QuotationDialog, { data: { rfq: details }, size: 'lg', disableClose: true })
      .closed.subscribe((saved) => this.done(saved, 'procurement.toast.quoted'));
  }

  protected award(details: RfqDetails, quotation: Quotation): void {
    this.dialogs
      .open<boolean>(AwardDialog, {
        data: { rfqId: details.id, currencyCode: details.currencyCode, quotation },
        disableClose: true,
      })
      .closed.subscribe((saved) =>
        this.done(
          saved,
          quotation.committeeRequired ? 'procurement.toast.proposed' : 'procurement.toast.awarded',
        ),
      );
  }

  protected createOrder(details: RfqDetails): void {
    this.dialogs
      .open<string>(OrderDialog, { data: { rfqId: details.id }, disableClose: true })
      .closed.subscribe((id) => {
        if (id) {
          this.toast.success('procurement.toast.orderCreated');
          void this.router.navigate(['/procurement/orders', id]);
        }
      });
  }

  private done(saved: boolean | undefined, message: string): void {
    if (saved) {
      this.toast.success(message);
      this.reload();
    }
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
    this.rfq.reload();
    this.progress.reload();
  }
}
