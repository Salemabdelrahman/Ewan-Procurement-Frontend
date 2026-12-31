import { Can } from '@core/auth/can-directive';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Quantity } from '@shared/business/amounts/quantity/quantity';
import { Alert } from '@shared/ui/alert/alert';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { Checkbox } from '@shared/ui/forms/checkbox/checkbox';
import { ToastService } from '@shared/ui/toast/toast-service';
import { formatDate } from '@shared/utils/format-date';
import { lastResult } from '@shared/utils/last-result';
import { ProcurementGateway } from '../../application/procurement-gateway';
import { asUtc, groupDemands, PurchaseDemand } from '../../domain/procurement.model';
import { DirectOrderDialog } from '../direct-order-dialog/direct-order-dialog';
import { RfqDialog } from '../rfq-dialog/rfq-dialog';

type Column = 'pick' | 'product' | 'quantity' | 'requisition' | 'required' | 'estimate';

@Component({
  selector: 'app-demands-tab',
  imports: [Can, Alert, Badge, Button, Checkbox, DataTable, DataTableCell, Quantity, TranslocoPipe],
  templateUrl: './demands-tab.html',
  styleUrl: '../styles/tab.scss',
})
export class DemandsTab {
  private readonly gateway = inject(ProcurementGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly demands = rxResource({ stream: () => this.gateway.demands() });
  protected readonly policy = rxResource({ stream: () => this.gateway.policy() });
  protected readonly rows = computed(() => (this.demands.hasValue() ? this.demands.value() : []));
  protected readonly picked = signal<ReadonlySet<string>>(new Set());
  protected readonly selection = computed(() =>
    this.rows().filter((row) => this.picked().has(row.demandLineId) && !row.inOpenRfq),
  );
  protected readonly rowKey = (row: PurchaseDemand): string => row.demandLineId;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<Column, string>>): readonly ColumnDef<PurchaseDemand>[] => [
      { key: 'pick', header: headers.pick, width: '4rem' },
      { key: 'product', header: headers.product, wrap: true },
      { key: 'quantity', header: headers.quantity },
      { key: 'requisition', header: headers.requisition, wrap: true },
      { key: 'required', header: headers.required },
      { key: 'estimate', header: headers.estimate },
    ],
  );

  protected toggle(row: PurchaseDemand, checked: boolean): void {
    const next = new Set(this.picked());
    if (checked) {
      next.add(row.demandLineId);
    } else {
      next.delete(row.demandLineId);
    }
    this.picked.set(next);
  }

  protected date(iso: string): string {
    return formatDate(asUtc(iso));
  }

  protected requestQuotes(): void {
    const groups = groupDemands(this.selection());
    const currencyCode = this.policy.hasValue() ? this.policy.value().currencyCode : 'SAR';
    this.dialogs
      .open<string>(RfqDialog, { data: { groups, currencyCode }, size: 'lg', disableClose: true })
      .closed.subscribe((id) => {
        if (id) {
          this.toast.success('procurement.toast.rfqCreated');
          void this.router.navigate(['/procurement/rfqs', id]);
        }
      });
  }

  protected buyDirect(): void {
    const groups = groupDemands(this.selection());
    const policy = this.policy.hasValue() ? this.policy.value() : null;
    this.dialogs
      .open<string>(DirectOrderDialog, { data: { groups, policy }, size: 'lg', disableClose: true })
      .closed.subscribe((id) => {
        if (id) {
          this.toast.success('procurement.toast.orderCreated');
          void this.router.navigate(['/procurement/orders', id]);
        }
      });
  }
}
