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
import { firstValueFrom, Observable } from 'rxjs';
import { InventoryGateway } from '../../../application/inventory-gateway';
import { StockItemRef } from '../../../domain/inventory-operations.model';
import { notifyFailure } from '../../notify-failure';

interface CorrectionRow extends StockItemRef {
  readonly id: string;
  readonly document: 'adjustments' | 'cycle-counts';
  readonly current: number;
  readonly after: number;
  readonly delta: number;
  readonly reasonKey: string | null;
  readonly reason: string;
  readonly by: string;
  readonly at: string;
  readonly canReview: boolean;
  readonly stale: boolean;
}

type CorrectionColumn =
  'product' | 'kind' | 'current' | 'delta' | 'after' | 'reason' | 'by' | 'actions';

@Component({
  selector: 'app-corrections-tab',
  imports: [Can, Badge, Button, DataTable, DataTableCell, Quantity, TranslocoPipe],
  templateUrl: './corrections-tab.html',
  styleUrl: '../../styles/tab.scss',
})
export class CorrectionsTab {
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
  protected readonly rows = computed((): readonly CorrectionRow[] => {
    if (!this.queues.hasValue()) {
      return [];
    }
    const { adjustments, counts } = this.queues.value();
    return [
      ...adjustments.map((item): CorrectionRow => ({
        ...item,
        document: 'adjustments',
        after: item.current + item.delta,
        reasonKey: item.reasonCode,
        by: item.requestedBy,
        at: item.requestedAt,
        stale: false,
      })),
      ...counts.map((item): CorrectionRow => ({
        ...item,
        document: 'cycle-counts',
        current: item.expected,
        after: item.counted,
        delta: item.variance,
        reasonKey: null,
        by: item.countedBy,
        at: item.countedAt,
        stale: item.current !== item.expected,
      })),
    ];
  });
  protected readonly dateTime = formatDateTime;
  protected readonly rowKey = (row: CorrectionRow): string => row.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<CorrectionColumn, string>>): readonly ColumnDef<CorrectionRow>[] => [
      { key: 'product', header: headers.product, wrap: true },
      { key: 'kind', header: headers.kind },
      { key: 'current', header: headers.current, align: 'end' },
      { key: 'delta', header: headers.delta, align: 'end' },
      { key: 'after', header: headers.after, align: 'end' },
      { key: 'reason', header: headers.reason, wrap: true },
      { key: 'by', header: headers.by },
      { key: 'actions', header: headers.actions, align: 'end', width: '12rem' },
    ],
  );

  protected async approve(row: CorrectionRow): Promise<void> {
    const confirmed = await this.dialogs.confirm({
      titleKey: 'inventory.corrections.approve',
      messageKey: 'inventory.corrections.approveMessage',
      params: { product: row.productName, quantity: row.after, unit: row.unit },
      confirmKey: 'inventory.corrections.approve',
    });
    if (confirmed) {
      await this.run(
        row.id,
        () => this.gateway.approve(row.document, row.id, uuid()),
        'inventory.corrections.approved',
      );
    }
  }

  protected async reject(row: CorrectionRow): Promise<void> {
    const confirmed = await this.dialogs.confirm({
      titleKey: 'inventory.corrections.reject',
      messageKey: 'inventory.corrections.rejectMessage',
      params: { product: row.productName },
      confirmKey: 'inventory.corrections.reject',
      tone: 'warning',
    });
    if (confirmed) {
      await this.run(
        row.id,
        () => this.gateway.reject(row.document, row.id),
        'inventory.corrections.rejected',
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
