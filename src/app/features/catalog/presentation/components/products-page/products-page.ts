import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Tone } from '@shared/models/tone';
import { Alert } from '@shared/ui/alert/alert';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { IconButton } from '@shared/ui/button/icon-button/icon-button';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { FilterBar } from '@shared/ui/filter-bar/filter-bar';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Paginator } from '@shared/ui/paginator/paginator';
import { SearchInput } from '@shared/ui/search-input/search-input';
import { ToastService } from '@shared/ui/toast/toast-service';
import { CatalogGateway } from '../../../application/catalog-gateway';
import {
  CATALOG_STATUS_KEYS,
  CATALOG_STATUSES,
  CatalogStatus,
  CatalogStatusKey,
  localName,
  Product,
  PRODUCT_TYPE_KEYS,
  ProductType,
  ProductTypeKey,
  SettableStatus,
} from '../../../domain/catalog.model';
import { CatalogAccess } from '../../catalog-access';
import { categoryOptions } from '../../category-options';
import { lastResult } from '../../last-result';
import { ProductStatusChanger } from '../../product-status-changer';
import { STATUS_TONES } from '../../status-tones';
import { ProductDialog, ProductDialogData } from '../product-dialog/product-dialog';
import {
  ProductImportDialog,
  ProductImportDialogData,
} from '../product-import-dialog/product-import-dialog';

type ProductColumn = 'code' | 'name' | 'type' | 'baseUom' | 'status' | 'actions';

@Component({
  selector: 'app-products-page',
  imports: [
    Alert,
    Badge,
    Button,
    DataTable,
    DataTableCell,
    FilterBar,
    IconButton,
    PageHeader,
    Paginator,
    RouterLink,
    SearchInput,
    Select,
    TranslocoPipe,
  ],
  templateUrl: './products-page.html',
  styleUrl: './products-page.scss',
})
export class ProductsPage {
  private readonly gateway = inject(CatalogGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);
  private readonly statusChanger = inject(ProductStatusChanger);
  private readonly language = inject(TranslocoService).activeLang;
  protected readonly canManage = inject(CatalogAccess).canManage;

  protected readonly search = signal('');
  protected readonly status = signal<CatalogStatus | null>(null);
  protected readonly categoryId = signal<string | null>(null);
  /** Values in the filter panel; applied with the Apply button. */
  protected readonly statusDraft = signal<CatalogStatus | null>(null);
  protected readonly categoryDraft = signal<string | null>(null);
  protected readonly page = signal(1);
  protected readonly pageSize = signal(20);
  /** Row whose status is being saved. */
  protected readonly busyId = signal<string | null>(null);

  protected readonly products = rxResource({
    params: () => ({
      search: this.search(),
      status: this.status(),
      categoryId: this.categoryId(),
      page: this.page(),
      pageSize: this.pageSize(),
    }),
    stream: ({ params }) => this.gateway.products(params),
  });
  protected readonly units = rxResource({ stream: () => this.gateway.units() });
  private readonly categories = rxResource({ stream: () => this.gateway.categories() });
  private readonly categoryList = computed(() =>
    this.categories.hasValue() ? this.categories.value() : [],
  );
  protected readonly categoryOptions = computed(() => categoryOptions(this.categoryList()));

  protected readonly rows = computed(() =>
    this.products.hasValue() ? this.products.value().items : [],
  );
  protected readonly total = computed(() =>
    this.products.hasValue() ? this.products.value().totalCount : 0,
  );
  private readonly unitList = computed(() => (this.units.hasValue() ? this.units.value() : []));
  protected readonly hasUnits = computed(() => this.unitList().length > 0);
  private readonly unitCodes = computed(
    () => new Map(this.unitList().map((unit) => [unit.id, unit.code])),
  );
  protected readonly rowKey = (product: Product): string => product.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<ProductColumn, string>>): readonly ColumnDef<Product>[] => [
      { key: 'code', header: headers.code, value: (row) => row.code, width: '9rem' },
      { key: 'name', header: headers.name, wrap: true },
      { key: 'type', header: headers.type },
      {
        key: 'baseUom',
        header: headers.baseUom,
        value: (row) => this.unitCodes().get(row.baseUomId),
      },
      { key: 'status', header: headers.status },
      { key: 'actions', header: headers.actions, align: 'end', width: '6rem' },
    ],
  );

  protected readonly statusOptions = lastResult(
    (labels: Readonly<Record<CatalogStatusKey, string>>): readonly Option<CatalogStatus>[] =>
      CATALOG_STATUSES.map((status) => ({
        value: status,
        label: labels[CATALOG_STATUS_KEYS[status]],
      })),
  );

  protected name(product: Product): string {
    return localName(product, this.language());
  }

  protected other(product: Product): string {
    return this.language() === 'en' ? product.nameAr : product.nameEn;
  }

  protected typeKey(type: ProductType): ProductTypeKey {
    return PRODUCT_TYPE_KEYS[type];
  }

  protected statusKey(status: CatalogStatus): CatalogStatusKey {
    return CATALOG_STATUS_KEYS[status];
  }

  protected statusTone(status: CatalogStatus): Tone {
    return STATUS_TONES[status];
  }

  protected onSearch(text: string): void {
    this.search.set(text);
    this.page.set(1);
  }

  protected applyFilters(): void {
    this.status.set(this.statusDraft());
    this.categoryId.set(this.categoryDraft());
    this.page.set(1);
  }

  protected clearFilters(): void {
    this.statusDraft.set(null);
    this.status.set(null);
    this.categoryDraft.set(null);
    this.categoryId.set(null);
    this.search.set('');
    this.page.set(1);
  }

  protected openCreate(): void {
    const data: ProductDialogData = { units: this.unitList(), categories: this.categoryList() };
    this.dialogs
      .open<boolean, ProductDialogData>(ProductDialog, { data, disableClose: true })
      .closed.subscribe((saved) => {
        if (saved) {
          this.toast.success('catalog.products.created');
          this.products.reload();
        }
      });
  }

  protected openImport(): void {
    const data: ProductImportDialogData = { units: this.unitList() };
    this.dialogs
      .open<number, ProductImportDialogData>(ProductImportDialog, {
        data,
        size: 'lg',
        disableClose: true,
      })
      .closed.subscribe((count) => {
        if (count) {
          this.toast.success('catalog.import.done', { count });
          this.products.reload();
        }
      });
  }

  protected async changeStatus(product: Product, status: SettableStatus): Promise<void> {
    this.busyId.set(product.id);
    const changed = await this.statusChanger.change(product, status);
    this.busyId.set(null);
    if (changed) {
      this.products.reload();
    }
  }
}
