import { Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { KeyValue } from '@shared/ui/key-value/key-value';
import { KeyValueList } from '@shared/ui/key-value/key-value-list/key-value-list';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { ToastService } from '@shared/ui/toast/toast-service';
import { ErrorState } from '@shared/ui/state/error-state/error-state';
import { CatalogGateway } from '../../../application/catalog-gateway';
import {
  CATALOG_STATUS_KEYS,
  categoryTree,
  isStocked,
  localName,
  Product,
  PRODUCT_TYPE_KEYS,
  SettableStatus,
} from '../../../domain/catalog.model';
import { CatalogAccess } from '../../catalog-access';
import { ProductStatusChanger } from '../../product-status-changer';
import { STATUS_TONES } from '../../status-tones';
import { ProductAccountsCard } from '../product-accounts-card/product-accounts-card';
import { ProductDialog, ProductDialogData } from '../product-dialog/product-dialog';
import { ProductHistoryCard } from '../product-history-card/product-history-card';
import { ProductImagesCard } from '../product-images-card/product-images-card';
import { ProductLimitsCard } from '../product-limits-card/product-limits-card';
import { ProductStorageCard } from '../product-storage-card/product-storage-card';
import { ProductUnitsCard } from '../product-units-card/product-units-card';

@Component({
  selector: 'app-product-details-page',
  imports: [
    Badge,
    Button,
    Card,
    ErrorState,
    KeyValue,
    KeyValueList,
    PageHeader,
    ProductAccountsCard,
    ProductHistoryCard,
    ProductImagesCard,
    ProductLimitsCard,
    ProductStorageCard,
    ProductUnitsCard,
    Skeleton,
    TranslocoPipe,
  ],
  templateUrl: './product-details-page.html',
  styles: ':host { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-5); }',
})
export class ProductDetailsPage {
  /** Product id from the URL. */
  readonly id = input.required<string>();

  private readonly gateway = inject(CatalogGateway);
  private readonly statusChanger = inject(ProductStatusChanger);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);
  private readonly language = inject(TranslocoService).activeLang;
  protected readonly canManage = inject(CatalogAccess).canManage;

  protected readonly saving = signal(false);
  protected readonly product = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.gateway.product(params),
  });
  protected readonly configuration = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.gateway.configuration(params),
  });
  protected readonly units = rxResource({ stream: () => this.gateway.units() });
  protected readonly categories = rxResource({ stream: () => this.gateway.categories() });
  /** Grows after every change, so the history card reads the new entry. */
  protected readonly historyVersion = signal(0);

  protected readonly unitList = computed(() => (this.units.hasValue() ? this.units.value() : []));
  protected readonly conversions = computed(() =>
    this.configuration.hasValue() ? this.configuration.value().conversions : [],
  );
  protected readonly limits = computed(() =>
    this.configuration.hasValue() ? this.configuration.value().limits : [],
  );

  protected readonly typeKeys = PRODUCT_TYPE_KEYS;
  protected readonly statusKeys = CATALOG_STATUS_KEYS;
  protected readonly tones = STATUS_TONES;
  protected readonly isStocked = isStocked;

  protected name(product: Product): string {
    return localName(product, this.language());
  }

  protected unitName(unitId: string): string {
    const unit = this.unitList().find((item) => item.id === unitId);
    return unit ? localName(unit, this.language()) : '—';
  }

  protected categoryPath(categoryId: string | null): string {
    const categories = this.categories.hasValue() ? this.categories.value() : [];
    return categoryTree(categories).find((node) => node.category.id === categoryId)?.path ?? '—';
  }

  protected refreshHistory(): void {
    this.historyVersion.update((version) => version + 1);
  }

  protected onProductChanged(): void {
    this.product.reload();
    this.refreshHistory();
  }

  protected onConfigurationChanged(): void {
    this.configuration.reload();
    this.refreshHistory();
  }

  protected openEdit(product: Product): void {
    const data: ProductDialogData = {
      units: this.unitList(),
      categories: this.categories.hasValue() ? this.categories.value() : [],
      product,
    };
    this.dialogs
      .open<boolean, ProductDialogData>(ProductDialog, { data, disableClose: true })
      .closed.subscribe((saved) => {
        if (saved) {
          this.toast.success('catalog.products.updated');
          this.onProductChanged();
        }
      });
  }

  protected async changeStatus(product: Product, status: SettableStatus): Promise<void> {
    this.saving.set(true);
    const changed = await this.statusChanger.change(product, status);
    this.saving.set(false);
    if (changed) {
      this.onProductChanged();
    }
  }
}
