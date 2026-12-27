import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { formatDateTime } from '@shared/utils/format-date';
import { lastResult } from '@shared/utils/last-result';
import { Badge } from '@shared/ui/badge/badge';
import { IconButton } from '@shared/ui/button/icon-button/icon-button';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { FilterBar } from '@shared/ui/filter-bar/filter-bar';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { SupplierGateway } from '../../../application/supplier-gateway';
import {
  BANK_CHANGE_STATUS_KEYS,
  BANK_CHANGE_STATUSES,
  BankChange,
  BankChangeStatus,
  BankChangeStatusKey,
} from '../../../domain/supplier.model';
import { BANK_CHANGE_TONES } from '../../status-tones';
import { SupplierAccess } from '../../supplier-access';
import { SupplierActions } from '../../supplier-actions';
import { SupplierFiles } from '../../supplier-files';

type QueueColumn = 'supplier' | 'iban' | 'requestedBy' | 'requestedAt' | 'status' | 'actions';

@Component({
  selector: 'app-bank-changes-page',
  imports: [
    Badge,
    DataTable,
    DataTableCell,
    FilterBar,
    IconButton,
    PageHeader,
    RouterLink,
    Select,
    TranslocoPipe,
  ],
  templateUrl: './bank-changes-page.html',
  styleUrl: '../suppliers-page/suppliers-page.scss',
})
export class BankChangesPage {
  private readonly gateway = inject(SupplierGateway);
  private readonly actions = inject(SupplierActions);
  protected readonly files = inject(SupplierFiles);
  protected readonly access = inject(SupplierAccess);

  protected readonly status = signal<BankChangeStatus | null>(1);
  protected readonly statusDraft = signal<BankChangeStatus | null>(1);
  protected readonly requests = rxResource({
    params: () => this.status(),
    stream: ({ params }) => this.gateway.bankChanges(params, null),
  });
  protected readonly rows = computed(() => (this.requests.hasValue() ? this.requests.value() : []));
  protected readonly statusKeys = BANK_CHANGE_STATUS_KEYS;
  protected readonly tones = BANK_CHANGE_TONES;
  protected readonly rowKey = (row: BankChange): string => row.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<QueueColumn, string>>): readonly ColumnDef<BankChange>[] => [
      { key: 'supplier', header: headers.supplier, wrap: true },
      { key: 'iban', header: headers.iban },
      { key: 'requestedBy', header: headers.requestedBy, value: (row) => row.requestedBy },
      {
        key: 'requestedAt',
        header: headers.requestedAt,
        value: (row) => formatDateTime(row.requestedAt),
      },
      { key: 'status', header: headers.status },
      { key: 'actions', header: headers.actions, align: 'end' },
    ],
  );

  protected readonly statusOptions = lastResult(
    (labels: Readonly<Record<BankChangeStatusKey, string>>): readonly Option<BankChangeStatus>[] =>
      BANK_CHANGE_STATUSES.map((status) => ({
        value: status,
        label: labels[BANK_CHANGE_STATUS_KEYS[status]],
      })),
  );

  protected applyFilters(): void {
    this.status.set(this.statusDraft());
  }

  protected clearFilters(): void {
    this.statusDraft.set(null);
    this.status.set(null);
  }

  protected async approve(change: BankChange): Promise<void> {
    if (await this.actions.approveBankChange(change)) {
      this.requests.reload();
    }
  }

  protected async reject(change: BankChange): Promise<void> {
    if (await this.actions.rejectBankChange(change)) {
      this.requests.reload();
    }
  }
}
