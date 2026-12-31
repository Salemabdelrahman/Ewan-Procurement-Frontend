import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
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
  Qualification,
  QUALIFICATION_STATUS_KEYS,
  QUALIFICATION_STATUSES,
  QualificationStatus,
  QualificationStatusKey,
} from '../../../domain/supplier.model';
import { QUALIFICATION_TONES } from '../../status-tones';
import { SupplierAccess } from '../../supplier-access';
import { SupplierActions } from '../../supplier-actions';

type QueueColumn = 'supplier' | 'product' | 'leadTimeDays' | 'requestedBy' | 'status' | 'actions';

@Component({
  selector: 'app-supplier-products-page',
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
  templateUrl: './supplier-products-page.html',
  styleUrl: '../suppliers-page/suppliers-page.scss',
})
export class SupplierProductsPage {
  private readonly gateway = inject(SupplierGateway);
  private readonly actions = inject(SupplierActions);
  private readonly language = inject(TranslocoService).activeLang;
  protected readonly access = inject(SupplierAccess);

  protected readonly status = signal<QualificationStatus | null>(1);
  protected readonly statusDraft = signal<QualificationStatus | null>(1);
  protected readonly items = rxResource({
    params: () => this.status(),
    stream: ({ params }) => this.gateway.qualifications({ status: params, supplierId: null }),
  });
  protected readonly rows = computed(() => (this.items.hasValue() ? this.items.value() : []));
  protected readonly statusKeys = QUALIFICATION_STATUS_KEYS;
  protected readonly tones = QUALIFICATION_TONES;
  protected readonly rowKey = (row: Qualification): string => row.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<QueueColumn, string>>): readonly ColumnDef<Qualification>[] => [
      { key: 'supplier', header: headers.supplier, wrap: true },
      { key: 'product', header: headers.product, wrap: true },
      {
        key: 'leadTimeDays',
        header: headers.leadTimeDays,
        value: (row) => String(row.leadTimeDays),
        align: 'end',
      },
      {
        key: 'requestedBy',
        header: headers.requestedBy,
        value: (row) => `${row.requestedBy} — ${formatDateTime(row.requestedAt)}`,
      },
      { key: 'status', header: headers.status },
      { key: 'actions', header: headers.actions, align: 'end' },
    ],
  );

  protected readonly statusOptions = lastResult(
    (
      labels: Readonly<Record<QualificationStatusKey, string>>,
    ): readonly Option<QualificationStatus>[] =>
      QUALIFICATION_STATUSES.map((status) => ({
        value: status,
        label: labels[QUALIFICATION_STATUS_KEYS[status]],
      })),
  );

  protected productName(item: Qualification): string {
    return this.language() === 'en' && item.productNameEn ? item.productNameEn : item.productNameAr;
  }

  protected applyFilters(): void {
    this.status.set(this.statusDraft());
  }

  protected clearFilters(): void {
    this.statusDraft.set(null);
    this.status.set(null);
  }

  protected async review(item: Qualification, approve: boolean): Promise<void> {
    if (await this.actions.reviewQualification(item, approve)) {
      this.items.reload();
    }
  }
}
