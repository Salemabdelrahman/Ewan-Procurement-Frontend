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
import { Paginator } from '@shared/ui/paginator/paginator';
import { ToastService } from '@shared/ui/toast/toast-service';
import { formatDateTime } from '@shared/utils/format-date';
import { lastResult } from '@shared/utils/last-result';
import { firstValueFrom } from 'rxjs';
import { InventoryGateway } from '../../../application/inventory-gateway';
import { StockIssue } from '../../../domain/inventory.model';
import { notifyFailure } from '../../notify-failure';

type IssueColumn = 'date' | 'product' | 'warehouse' | 'beneficiary' | 'status' | 'actions';

@Component({
  selector: 'app-issues-tab',
  imports: [Badge, Button, DataTable, DataTableCell, Paginator, Quantity, TranslocoPipe],
  templateUrl: './issues-tab.html',
  styleUrl: '../../styles/tab.scss',
})
export class IssuesTab {
  readonly version = input(0);
  readonly changed = output();

  private readonly gateway = inject(InventoryGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);

  protected readonly page = signal(1);
  protected readonly pageSize = signal(20);
  protected readonly busyId = signal<string | null>(null);
  protected readonly issues = rxResource({
    params: () => ({ page: this.page(), pageSize: this.pageSize(), version: this.version() }),
    stream: ({ params }) => this.gateway.issues(params.page, params.pageSize),
  });
  protected readonly rows = computed(() =>
    this.issues.hasValue() ? this.issues.value().items : [],
  );
  protected readonly total = computed(() =>
    this.issues.hasValue() ? this.issues.value().totalCount : 0,
  );
  protected readonly rowKey = (row: StockIssue): string => row.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<IssueColumn, string>>): readonly ColumnDef<StockIssue>[] => [
      { key: 'date', header: headers.date, value: (row) => formatDateTime(row.postedAt) },
      { key: 'product', header: headers.product, wrap: true },
      { key: 'warehouse', header: headers.warehouse, value: (row) => row.warehouseName },
      { key: 'beneficiary', header: headers.beneficiary, value: (row) => row.beneficiaryName },
      { key: 'status', header: headers.status, wrap: true },
      { key: 'actions', header: headers.actions, align: 'end', width: '10rem' },
    ],
  );

  protected async acknowledge(issue: StockIssue): Promise<void> {
    const reference = await this.dialogs.askReason({
      titleKey: 'inventory.issues.acknowledgeTitle',
      messageKey: 'inventory.issues.acknowledgeMessage',
      labelKey: 'inventory.issues.reference',
      confirmKey: 'inventory.issues.acknowledge',
    });
    if (!reference) {
      return;
    }
    this.busyId.set(issue.id);
    try {
      await firstValueFrom(this.gateway.acknowledge(issue.id, reference));
      this.toast.success('inventory.issues.acknowledgedToast');
      this.changed.emit();
    } catch (error) {
      notifyFailure(this.toast, error);
    } finally {
      this.busyId.set(null);
    }
  }
}
