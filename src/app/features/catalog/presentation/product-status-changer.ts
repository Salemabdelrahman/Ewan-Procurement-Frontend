import { inject, Injectable } from '@angular/core';
import { mapHttpError } from '@core/errors/map-http-error';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { ToastService } from '@shared/ui/toast/toast-service';
import { firstValueFrom } from 'rxjs';
import { CatalogGateway } from '../application/catalog-gateway';
import { Product, SettableStatus } from '../domain/catalog.model';

/** Activates or deactivates a product. Used by the list and the details page. */
@Injectable({ providedIn: 'root' })
export class ProductStatusChanger {
  private readonly gateway = inject(CatalogGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);

  /** Resolves with true when the server saved the new status. */
  async change(product: Product, status: SettableStatus): Promise<boolean> {
    if (status === 3 && !(await this.confirmDeactivation(product))) {
      return false;
    }
    try {
      await firstValueFrom(this.gateway.setProductStatus(product.id, status));
      this.toast.success(
        status === 2 ? 'catalog.products.activated' : 'catalog.products.deactivated',
      );
      return true;
    } catch (error) {
      const failure = mapHttpError(error);
      if (failure.detail) {
        this.toast.show({ tone: 'danger', text: failure.detail });
      } else {
        this.toast.error(failure.messageKey);
      }
      return false;
    }
  }

  private confirmDeactivation(product: Product): Promise<boolean> {
    return this.dialogs.confirm({
      titleKey: 'catalog.products.deactivateTitle',
      messageKey: 'catalog.products.deactivateMessage',
      params: { code: product.code },
      confirmKey: 'catalog.products.deactivate',
      tone: 'warning',
    });
  }
}
