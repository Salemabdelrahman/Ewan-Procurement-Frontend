import { Component, computed, inject, input, output } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { Option } from '@shared/ui/forms/option';
import { KeyValue } from '@shared/ui/key-value/key-value';
import { KeyValueList } from '@shared/ui/key-value/key-value-list/key-value-list';
import { ToastService } from '@shared/ui/toast/toast-service';
import { CatalogGateway } from '../../../application/catalog-gateway';
import { Product } from '../../../domain/catalog.model';
import { CatalogAccess } from '../../catalog-access';
import {
  ProductStorageDialog,
  ProductStorageDialogData,
} from '../product-storage-dialog/product-storage-dialog';

/** How the warehouse keeps the product: expiry dates, serial numbers and allowed places. */
@Component({
  selector: 'app-product-storage-card',
  imports: [Button, Card, KeyValue, KeyValueList, TranslocoPipe],
  templateUrl: './product-storage-card.html',
})
export class ProductStorageCard {
  readonly product = input.required<Product>();
  /** The product must be read again. */
  readonly changed = output();

  private readonly gateway = inject(CatalogGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);
  protected readonly canManage = inject(CatalogAccess).canManage;

  protected readonly warehouses = rxResource({ stream: () => this.gateway.warehouses() });
  private readonly locations = computed<readonly Option<string>[]>(() =>
    (this.warehouses.hasValue() ? this.warehouses.value() : []).flatMap((warehouse) =>
      warehouse.locations.map((location) => ({
        value: location.id,
        label: `${warehouse.name} / ${location.name}`,
        description: location.code,
      })),
    ),
  );
  protected readonly allowedNames = computed(() => {
    const allowed = new Set(this.product().allowedLocationIds);
    return this.locations()
      .filter((option) => allowed.has(option.value))
      .map((option) => option.label);
  });

  protected openEdit(): void {
    const data: ProductStorageDialogData = {
      product: this.product(),
      locations: this.locations(),
    };
    this.dialogs
      .open<boolean, ProductStorageDialogData>(ProductStorageDialog, { data, disableClose: true })
      .closed.subscribe((saved) => {
        if (saved) {
          this.toast.success('catalog.storage.saved');
          this.changed.emit();
        }
      });
  }
}
