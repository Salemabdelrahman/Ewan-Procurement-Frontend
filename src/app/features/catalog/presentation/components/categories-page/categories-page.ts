import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { IconButton } from '@shared/ui/button/icon-button/icon-button';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { ToastService } from '@shared/ui/toast/toast-service';
import { CatalogGateway } from '../../../application/catalog-gateway';
import { Category, CategoryNode, categoryTree } from '../../../domain/catalog.model';
import { CatalogAccess } from '../../catalog-access';
import { lastResult } from '../../last-result';
import { CategoryDialog, CategoryDialogData } from '../category-dialog/category-dialog';

type CategoryColumn = 'name' | 'code' | 'status' | 'actions';

/** The category tree: every category is listed under its parent. */
@Component({
  selector: 'app-categories-page',
  imports: [Badge, Button, DataTable, DataTableCell, IconButton, PageHeader, TranslocoPipe],
  templateUrl: './categories-page.html',
  styles: ':host { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-5); }',
})
export class CategoriesPage {
  private readonly gateway = inject(CatalogGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);
  protected readonly canManage = inject(CatalogAccess).canManage;

  protected readonly categories = rxResource({ stream: () => this.gateway.categories() });
  private readonly list = computed(() =>
    this.categories.hasValue() ? this.categories.value() : [],
  );
  protected readonly rows = computed(() => categoryTree(this.list()));
  protected readonly rowKey = (row: CategoryNode): string => row.category.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<CategoryColumn, string>>): readonly ColumnDef<CategoryNode>[] => [
      { key: 'name', header: headers.name, wrap: true },
      { key: 'code', header: headers.code, value: (row) => row.category.code, width: '9rem' },
      { key: 'status', header: headers.status, width: '9rem' },
      { key: 'actions', header: headers.actions, align: 'end', width: '6rem' },
    ],
  );

  /** Without `category` the dialog adds a new one. */
  protected open(category?: Category): void {
    const data: CategoryDialogData = { categories: this.list(), category };
    this.dialogs
      .open<boolean, CategoryDialogData>(CategoryDialog, { data, disableClose: true })
      .closed.subscribe((saved) => {
        if (saved) {
          this.toast.success('catalog.categories.saved');
          this.categories.reload();
        }
      });
  }
}
