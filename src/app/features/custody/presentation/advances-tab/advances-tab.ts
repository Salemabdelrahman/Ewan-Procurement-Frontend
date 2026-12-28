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
import { CustodyGateway } from '../../application/custody-gateway';
import {
  Advance,
  ADVANCE_STATUS,
  AdvanceStep,
  asUtc,
  money,
  Settlement,
} from '../../domain/custody.model';
import { AdvanceDialog } from '../advance-dialog/advance-dialog';
import { actionRunner } from '../run-action';
import { SettleDialog } from '../settle-dialog/settle-dialog';

type Column = 'employee' | 'amount' | 'outstanding' | 'status' | 'actions';

@Component({
  selector: 'app-advances-tab',
  imports: [Can, Badge, Button, DataTable, DataTableCell, TranslocoPipe],
  templateUrl: './advances-tab.html',
  styleUrl: '../styles/tab.scss',
})
export class AdvancesTab {
  private readonly gateway = inject(CustodyGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);

  protected readonly data = rxResource({ stream: () => this.gateway.operations() });
  protected readonly rows = computed(() =>
    this.data.hasValue() ? this.data.value().advances : [],
  );
  protected readonly statuses = ADVANCE_STATUS;
  protected readonly amount = money;
  protected readonly rowKey = (row: Advance): string => row.id;
  private readonly runner = actionRunner(this.toast, () => this.data.reload());
  protected readonly busy = this.runner.busy;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<Column, string>>): readonly ColumnDef<Advance>[] => [
      { key: 'employee', header: headers.employee, wrap: true },
      {
        key: 'amount',
        header: headers.amount,
        value: (row) => money(row.amount, row.currencyCode),
      },
      {
        key: 'outstanding',
        header: headers.outstanding,
        value: (row) => money(row.outstandingAmount, row.currencyCode),
      },
      { key: 'status', header: headers.status, wrap: true },
      { key: 'actions', header: headers.actions, align: 'end', width: '14rem' },
    ],
  );

  protected date(iso: string): string {
    return formatDate(asUtc(iso));
  }

  protected settlementText(row: Advance, item: Settlement): Record<string, string> {
    return {
      documented: money(item.documentedAmount, row.currencyCode),
      returned: money(item.returnedCashAmount, row.currencyCode),
      evidence: item.evidenceReference,
      name: item.approvedByName,
    };
  }

  protected add(): void {
    this.dialogs
      .open<boolean>(AdvanceDialog, { size: 'sm', disableClose: true })
      .closed.subscribe((saved) => this.saved(saved, 'custody.toast.created'));
  }

  protected settle(advance: Advance): void {
    this.dialogs
      .open<boolean>(SettleDialog, { data: { advance }, size: 'sm', disableClose: true })
      .closed.subscribe((saved) => this.saved(saved, 'custody.toast.settled'));
  }

  protected async move(advance: Advance, step: AdvanceStep): Promise<void> {
    if (step === 'reject') {
      const confirmed = await this.dialogs.confirm({
        titleKey: 'custody.advances.reject',
        messageKey: 'custody.advances.rejectMessage',
        params: { name: advance.employeeName },
        confirmKey: 'custody.advances.reject',
        tone: 'danger',
      });
      if (!confirmed) {
        return;
      }
    }
    await this.runner.run(this.gateway.moveAdvance(advance.id, step), `custody.toast.${step}`);
  }

  private saved(saved: boolean | undefined, message: string): void {
    if (saved) {
      this.toast.success(message);
      this.data.reload();
    }
  }
}
