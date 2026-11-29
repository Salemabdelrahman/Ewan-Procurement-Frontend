import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SortState } from '@shared/models/paged-result';
import { provideTesting } from '../../../../testing/provide-testing';
import { DataTable, RowKey } from './data-table';
import { DataTableCell } from './data-table-cell';
import { ColumnDef } from './data-table.model';

interface Row {
  id: number;
  name: string;
}

@Component({
  imports: [DataTable, DataTableCell],
  template: `
    <app-data-table
      caption="Items"
      selectable
      [columns]="columns"
      [rows]="rows()"
      [rowKey]="key"
      [failed]="failed()"
      [(sort)]="sort"
      [(selection)]="selection"
    >
      <ng-template appCell="custom" [appCellOf]="rows()" let-row
        ><b>{{ row.name }}!</b></ng-template
      >
    </app-data-table>
  `,
})
class Host {
  readonly rows = signal<readonly Row[]>([
    { id: 1, name: 'A' },
    { id: 2, name: 'B' },
  ]);
  readonly failed = signal(false);
  readonly sort = signal<SortState | null>(null);
  readonly selection = signal<ReadonlySet<RowKey>>(new Set());
  readonly key = (row: Row) => row.id;
  readonly columns: readonly ColumnDef<Row>[] = [
    { key: 'name', header: 'Name', value: (row) => row.name, sortable: true },
    { key: 'custom', header: 'Custom' },
  ];
}

describe('DataTable', () => {
  let fixture: ComponentFixture<Host>;
  const element = () => fixture.nativeElement as HTMLElement;
  const click = async (target: HTMLElement) => {
    target.click();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: provideTesting() });
    fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
  });

  it('renders values and custom cells', () => {
    expect(element().querySelectorAll('tbody tr')).toHaveLength(2);
    expect(element().querySelector('tbody b')?.textContent).toBe('A!');
  });

  it('cycles the sort and tells screen readers', async () => {
    const header = element().querySelector<HTMLElement>('th .sort')!;
    const cell = header.closest('th')!;
    expect(cell.getAttribute('aria-sort')).toBe('none');
    await click(header);
    expect(cell.getAttribute('aria-sort')).toBe('ascending');
    await click(header);
    expect(fixture.componentInstance.sort()).toEqual({ key: 'name', direction: 'desc' });
    await click(header);
    expect(fixture.componentInstance.sort()).toBeNull();
  });

  it('selects the page but keeps rows selected on other pages', async () => {
    fixture.componentInstance.selection.set(new Set([99]));
    await fixture.whenStable();
    const all = element().querySelector<HTMLInputElement>('thead input')!;
    await click(all);
    expect([...fixture.componentInstance.selection()]).toEqual([99, 1, 2]);
    await click(all);
    expect([...fixture.componentInstance.selection()]).toEqual([99]);
  });

  it('shows the empty and the failed state', async () => {
    fixture.componentInstance.rows.set([]);
    await fixture.whenStable();
    expect(element().textContent).toContain('No data');
    fixture.componentInstance.failed.set(true);
    await fixture.whenStable();
    expect(element().textContent).toContain('could not be loaded');
  });
});
