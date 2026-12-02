import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  contentChildren,
  input,
  model,
  output,
  TemplateRef,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { SortState } from '@shared/models/paged-result';
import { Checkbox } from '../forms/checkbox/checkbox';
import { Icon } from '../icon/icon';
import { IconName } from '../icon/icon-registry';
import { Skeleton } from '../skeleton/skeleton';
import { EmptyState } from '../state/empty-state/empty-state';
import { ErrorState } from '../state/error-state/error-state';
import { CellContext, DataTableCell } from './data-table-cell';
import { ColumnDef } from './data-table.model';

export type RowKey = string | number;

/**
 * List screen table. It only displays one page: sorting, paging and filtering
 * are done by the server and arrive through the inputs.
 */
@Component({
  selector: 'app-data-table',
  imports: [Checkbox, EmptyState, ErrorState, Icon, NgTemplateOutlet, Skeleton, TranslocoPipe],
  templateUrl: './data-table.html',
  styleUrl: './data-table.scss',
})
export class DataTable<T> {
  readonly columns = input.required<readonly ColumnDef<T>[]>();
  readonly rows = input.required<readonly T[]>();
  readonly rowKey = input.required<(row: T) => RowKey>();
  /** Describes the table for screen readers. */
  readonly caption = input.required<string>();
  readonly loading = input(false, { transform: booleanAttribute });
  readonly failed = input(false, { transform: booleanAttribute });
  readonly selectable = input(false, { transform: booleanAttribute });
  readonly emptyHeading = input('');
  readonly emptyMessage = input('');

  readonly sort = model<SortState | null>(null);
  readonly selection = model<ReadonlySet<RowKey>>(new Set());
  readonly retry = output();

  protected readonly skeletonRows = Array.from({ length: 6 }, (_, index) => index);
  private readonly cells = contentChildren<DataTableCell<T>>(DataTableCell);
  private readonly templates = computed(
    () => new Map(this.cells().map((cell) => [cell.appCell(), cell.template])),
  );
  protected readonly columnCount = computed(
    () => this.columns().length + (this.selectable() ? 1 : 0),
  );
  protected readonly selectedOnPage = computed(
    () => this.rows().filter((row) => this.selection().has(this.rowKey()(row))).length,
  );
  protected readonly allSelected = computed(
    () => this.rows().length > 0 && this.selectedOnPage() === this.rows().length,
  );

  protected template(key: string): TemplateRef<CellContext<T>> | null {
    return this.templates().get(key) ?? null;
  }

  protected sortIcon(column: ColumnDef<T>): IconName {
    const sort = this.sort();
    return sort?.key === column.key ? `sort-${sort.direction}` : 'sort';
  }

  protected ariaSort(column: ColumnDef<T>): 'ascending' | 'descending' | 'none' | null {
    if (!column.sortable) {
      return null;
    }
    const sort = this.sort();
    if (sort?.key !== column.key) {
      return 'none';
    }
    return sort.direction === 'asc' ? 'ascending' : 'descending';
  }

  /** Ascending, then descending, then back to the server's default order. */
  protected toggleSort(column: ColumnDef<T>): void {
    const sort = this.sort();
    if (sort?.key !== column.key) {
      this.sort.set({ key: column.key, direction: 'asc' });
    } else {
      this.sort.set(sort.direction === 'asc' ? { key: column.key, direction: 'desc' } : null);
    }
  }

  protected toggleRow(row: T): void {
    const key = this.rowKey()(row);
    const next = new Set(this.selection());
    if (!next.delete(key)) {
      next.add(key);
    }
    this.selection.set(next);
  }

  protected togglePage(selected: boolean): void {
    const next = new Set(this.selection());
    for (const row of this.rows()) {
      const key = this.rowKey()(row);
      if (selected) {
        next.add(key);
      } else {
        next.delete(key);
      }
    }
    this.selection.set(next);
  }
}
