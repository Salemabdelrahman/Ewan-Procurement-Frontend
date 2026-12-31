import { Can } from '@core/auth/can-directive';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Paginator } from '@shared/ui/paginator/paginator';
import { SearchInput } from '@shared/ui/search-input/search-input';
import { formatDate } from '@shared/utils/format-date';
import { lastResult } from '@shared/utils/last-result';
import { RequisitionGateway } from '../../application/requisition-gateway';
import {
  RequisitionStatusId,
  RequisitionSummary,
  STATUS_IDS,
  STATUS_KEYS,
} from '../../domain/requisition.model';
import { statusTone } from '../../domain/status-tone';

type Column = 'number' | 'requester' | 'warehouse' | 'total' | 'status' | 'actions';

@Component({
  selector: 'app-requisitions-page',
  imports: [
    Can,
    Badge,
    Button,
    DataTable,
    DataTableCell,
    PageHeader,
    Paginator,
    RouterLink,
    SearchInput,
    Select,
    TranslocoPipe,
  ],
  templateUrl: './requisitions-page.html',
  styleUrl: './requisitions-page.scss',
})
export class RequisitionsPage {
  private readonly gateway = inject(RequisitionGateway);

  protected readonly statusKeys = STATUS_KEYS;
  protected readonly tone = statusTone;
  protected readonly mine = signal<boolean | null>(true);
  protected readonly status = signal<RequisitionStatusId | null>(null);
  protected readonly search = signal('');
  protected readonly pageSize = signal(20);
  protected readonly page = linkedSignal({
    source: () => [this.mine(), this.status(), this.search()],
    computation: () => 1,
  });
  protected readonly requisitions = rxResource({
    params: () => ({
      mine: this.mine() ?? false,
      status: this.status(),
      search: this.search(),
      page: this.page(),
      pageSize: this.pageSize(),
    }),
    stream: ({ params }) => this.gateway.list(params),
  });
  protected readonly rows = computed(() =>
    this.requisitions.hasValue() ? this.requisitions.value().items : [],
  );
  protected readonly total = computed(() =>
    this.requisitions.hasValue() ? this.requisitions.value().totalCount : 0,
  );
  protected readonly rowKey = (row: RequisitionSummary): string => row.id;

  protected readonly scopeOptions = lastResult((labels: string): readonly Option<boolean>[] => {
    const [mine, all] = labels.split('|');
    return [
      { value: true, label: mine },
      { value: false, label: all },
    ];
  });

  protected readonly statusOptions = lastResult(
    (labels: string): readonly Option<RequisitionStatusId>[] => {
      const names = labels.split('|');
      return STATUS_IDS.map((value, index) => ({ value, label: names[index] }));
    },
  );

  protected readonly columns = lastResult(
    (headers: Readonly<Record<Column, string>>): readonly ColumnDef<RequisitionSummary>[] => [
      { key: 'number', header: headers.number, wrap: true },
      { key: 'requester', header: headers.requester, wrap: true },
      { key: 'warehouse', header: headers.warehouse, value: (row) => row.warehouseName },
      {
        key: 'total',
        header: headers.total,
        value: (row) => row.estimatedTotal.toLocaleString('en'),
      },
      { key: 'status', header: headers.status },
      { key: 'actions', header: headers.actions, align: 'end', width: '8rem' },
    ],
  );

  protected asStatus(value: number): RequisitionStatusId {
    return value as RequisitionStatusId;
  }

  protected date(iso: string): string {
    return formatDate(iso);
  }
}
