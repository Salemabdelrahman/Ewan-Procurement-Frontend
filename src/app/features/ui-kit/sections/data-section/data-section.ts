import { Component, computed, signal } from '@angular/core';
import { DocumentStatus } from '@shared/business/document-status/document-status';
import { DocumentStatusBadge } from '@shared/business/document-status/document-status-badge/document-status-badge';
import { Money } from '@shared/business/amounts/money/money';
import { SortState } from '@shared/models/paged-result';
import { Button } from '@shared/ui/button/button';
import { IconButton } from '@shared/ui/button/icon-button/icon-button';
import { Card } from '@shared/ui/card/card';
import { DataTable, RowKey } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { FilterBar } from '@shared/ui/filter-bar/filter-bar';
import { DateInput } from '@shared/ui/forms/date-input/date-input';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
import { KeyValue } from '@shared/ui/key-value/key-value';
import { KeyValueList } from '@shared/ui/key-value/key-value-list/key-value-list';
import { Paginator } from '@shared/ui/paginator/paginator';
import { SearchInput } from '@shared/ui/search-input/search-input';

interface Row {
  readonly id: number;
  readonly number: string;
  readonly requester: string;
  readonly amount: number;
  readonly status: DocumentStatus;
}

const STATUSES: readonly DocumentStatus[] = [
  'Draft',
  'PendingApproval',
  'Approved',
  'PartiallyFulfilled',
  'Fulfilled',
  'Rejected',
];
const ROWS: readonly Row[] = Array.from({ length: 47 }, (_, index) => ({
  id: index + 1,
  number: `PR-2026-${String(index + 1).padStart(4, '0')}`,
  requester: ['أحمد علي', 'سارة محمد', 'خالد عمر'][index % 3],
  amount: ((index * 731) % 12000) + 90.5,
  status: STATUSES[index % STATUSES.length],
}));

@Component({
  selector: 'app-data-section',
  imports: [
    Button,
    Card,
    DataTable,
    DataTableCell,
    DateInput,
    DocumentStatusBadge,
    FilterBar,
    IconButton,
    KeyValue,
    KeyValueList,
    Money,
    Paginator,
    SearchInput,
    TextInput,
  ],
  templateUrl: './data-section.html',
  styleUrl: '../styles/section.scss',
})
export class DataSection {
  protected readonly state = signal<'ready' | 'loading' | 'failed'>('ready');
  protected readonly query = signal('');
  protected readonly sort = signal<SortState | null>(null);
  protected readonly selection = signal<ReadonlySet<RowKey>>(new Set());
  protected readonly pageNumber = signal(1);
  protected readonly pageSize = signal(10);

  protected readonly rowKey = (row: Row) => row.id;
  protected readonly columns: readonly ColumnDef<Row>[] = [
    { key: 'number', header: 'Number', value: (row) => row.number, sortable: true },
    { key: 'requester', header: 'Requester', value: (row) => row.requester, sortable: true },
    { key: 'amount', header: 'Amount', sortable: true, align: 'end' },
    { key: 'status', header: 'Status' },
    { key: 'actions', header: '', width: '6rem' },
  ];

  protected readonly filtered = computed(() => {
    const sort = this.sort();
    const rows = ROWS.filter((row) => `${row.number} ${row.requester}`.includes(this.query()));
    return sort ? [...rows].sort((a, b) => compare(a, b, sort)) : rows;
  });
  protected readonly page = computed(() => {
    const start = (this.pageNumber() - 1) * this.pageSize();
    return this.filtered().slice(start, start + this.pageSize());
  });
}

function compare(a: Row, b: Row, { key, direction }: SortState): number {
  const field = key as 'number' | 'requester' | 'amount';
  const order = field === 'amount' ? a.amount - b.amount : a[field].localeCompare(b[field], 'ar');
  return direction === 'asc' ? order : -order;
}
