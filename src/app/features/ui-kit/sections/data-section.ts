import { Component, computed, signal } from '@angular/core';
import { DocumentStatus } from '@shared/business/document-status/document-status';
import { DocumentStatusBadge } from '@shared/business/document-status/document-status-badge';
import { Money } from '@shared/business/amounts/money';
import { SortState } from '@shared/models/paged-result';
import { Button } from '@shared/ui/button/button';
import { IconButton } from '@shared/ui/button/icon-button';
import { Card } from '@shared/ui/card/card';
import { DataTable, RowKey } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { FilterBar } from '@shared/ui/filter-bar/filter-bar';
import { DateInput } from '@shared/ui/forms/date-input';
import { TextInput } from '@shared/ui/forms/text-input';
import { KeyValue, KeyValueList } from '@shared/ui/key-value/key-value';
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
  template: `
    <app-card heading="List screen" flush>
      <div cardActions class="row">
        <button appButton type="button" size="sm" (click)="state.set('ready')">Ready</button>
        <button appButton type="button" size="sm" (click)="state.set('loading')">Loading</button>
        <button appButton type="button" size="sm" (click)="state.set('failed')">Failed</button>
        <button appButton type="button" size="sm" (click)="query.set('zzz')">Empty</button>
      </div>
      <app-filter-bar [activeCount]="query() ? 1 : 0" (cleared)="query.set('')">
        <app-search-input filterSearch [(value)]="query" />
        <app-text-input label="Requester" />
        <app-date-input label="From" />
      </app-filter-bar>
      <app-data-table
        caption="Requisitions"
        selectable
        [columns]="columns"
        [rows]="page()"
        [rowKey]="rowKey"
        [loading]="state() === 'loading'"
        [failed]="state() === 'failed'"
        [(sort)]="sort"
        [(selection)]="selection"
        (retry)="state.set('ready')"
      >
        <ng-template appCell="amount" [appCellOf]="page()" let-row>
          <app-money [amount]="row.amount" />
        </ng-template>
        <ng-template appCell="status" [appCellOf]="page()" let-row>
          <app-document-status-badge [status]="row.status" />
        </ng-template>
        <ng-template appCell="actions">
          <button appIconButton icon="eye" label="View"></button>
          <button appIconButton icon="edit" label="Edit"></button>
        </ng-template>
      </app-data-table>
      <app-paginator [total]="filtered().length" [(page)]="pageNumber" [(pageSize)]="pageSize" />
    </app-card>

    <app-card heading="Details">
      <app-key-value-list>
        <app-key-value label="Number">PR-2026-0001</app-key-value>
        <app-key-value label="Requester">أحمد علي</app-key-value>
        <app-key-value label="Empty value" />
      </app-key-value-list>
    </app-card>
  `,
  styleUrl: './section.scss',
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
