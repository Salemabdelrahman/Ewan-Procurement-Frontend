import { Component, computed, inject, input, output } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { formatDateTime } from '@shared/utils/format-date';
import { lastResult } from '@shared/utils/last-result';
import { Alert } from '@shared/ui/alert/alert';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { IconButton } from '@shared/ui/button/icon-button/icon-button';
import { Card } from '@shared/ui/card/card';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { KeyValue } from '@shared/ui/key-value/key-value';
import { KeyValueList } from '@shared/ui/key-value/key-value-list/key-value-list';
import { ToastService } from '@shared/ui/toast/toast-service';
import { SupplierGateway } from '../../../application/supplier-gateway';
import { BANK_CHANGE_STATUS_KEYS, BankChange, Supplier } from '../../../domain/supplier.model';
import { BANK_CHANGE_TONES } from '../../status-tones';
import { SupplierAccess } from '../../supplier-access';
import { SupplierActions } from '../../supplier-actions';
import { SupplierFiles } from '../../supplier-files';
import { BankChangeDialog, BankChangeDialogData } from '../bank-change-dialog/bank-change-dialog';

type BankColumn = 'requestedAt' | 'iban' | 'bankName' | 'requestedBy' | 'status' | 'actions';

@Component({
  selector: 'app-supplier-bank-card',
  imports: [
    Alert,
    Badge,
    Button,
    Card,
    DataTable,
    DataTableCell,
    IconButton,
    KeyValue,
    KeyValueList,
    TranslocoPipe,
  ],
  templateUrl: './supplier-bank-card.html',
  styles: `
    .current {
      padding: var(--space-4) var(--space-5);
    }
    .sub {
      display: block;
      color: var(--color-text-muted);
      font-size: var(--text-sm);
    }
  `,
})
export class SupplierBankCard {
  readonly supplier = input.required<Supplier>();
  readonly changed = output();

  private readonly gateway = inject(SupplierGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);
  private readonly actions = inject(SupplierActions);
  protected readonly files = inject(SupplierFiles);
  protected readonly access = inject(SupplierAccess);

  protected readonly history = rxResource({
    params: () => this.supplier().id,
    stream: ({ params }) => this.gateway.bankChanges(null, params),
  });
  protected readonly rows = computed(() => (this.history.hasValue() ? this.history.value() : []));
  protected readonly statusKeys = BANK_CHANGE_STATUS_KEYS;
  protected readonly tones = BANK_CHANGE_TONES;
  protected readonly rowKey = (row: BankChange): string => row.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<BankColumn, string>>): readonly ColumnDef<BankChange>[] => [
      {
        key: 'requestedAt',
        header: headers.requestedAt,
        value: (row) => formatDateTime(row.requestedAt),
      },
      { key: 'iban', header: headers.iban },
      { key: 'bankName', header: headers.bankName, value: (row) => row.bankName },
      { key: 'requestedBy', header: headers.requestedBy, value: (row) => row.requestedBy },
      { key: 'status', header: headers.status, wrap: true },
      { key: 'actions', header: headers.actions, align: 'end' },
    ],
  );

  protected openRequest(): void {
    const supplier = this.supplier();
    const data: BankChangeDialogData = { supplierId: supplier.id, supplierCode: supplier.code };
    this.dialogs
      .open<boolean, BankChangeDialogData>(BankChangeDialog, { data, disableClose: true })
      .closed.subscribe((saved) => {
        if (saved) {
          this.toast.success('suppliers.bank.requested');
          this.reload();
        }
      });
  }

  protected async approve(change: BankChange): Promise<void> {
    if (await this.actions.approveBankChange(change)) {
      this.reload();
    }
  }

  protected async reject(change: BankChange): Promise<void> {
    if (await this.actions.rejectBankChange(change)) {
      this.reload();
    }
  }

  private reload(): void {
    this.history.reload();
    this.changed.emit();
  }
}
