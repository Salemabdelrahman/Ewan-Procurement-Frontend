import { inject, Injectable } from '@angular/core';
import { mapHttpError } from '@core/errors/map-http-error';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { ToastService } from '@shared/ui/toast/toast-service';
import { firstValueFrom, Observable } from 'rxjs';
import { WarehouseGateway } from '../application/warehouse-gateway';
import { Warehouse, WarehouseLocation } from '../domain/warehouse.model';

@Injectable({ providedIn: 'root' })
export class WarehouseActions {
  private readonly gateway = inject(WarehouseGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);

  async toggle(warehouse: Warehouse): Promise<boolean> {
    if (warehouse.isActive) {
      const confirmed = await this.dialogs.confirm({
        titleKey: 'warehouses.status.deactivateTitle',
        messageKey: 'warehouses.status.deactivateMessage',
        params: { code: warehouse.code },
        confirmKey: 'warehouses.status.deactivate',
        tone: 'warning',
      });
      if (!confirmed) {
        return false;
      }
    }
    return this.save(
      this.gateway.setStatus(warehouse.id, !warehouse.isActive),
      warehouse.isActive ? 'warehouses.status.deactivated' : 'warehouses.status.activated',
    );
  }

  async toggleLocation(warehouse: Warehouse, location: WarehouseLocation): Promise<boolean> {
    if (location.isActive) {
      const confirmed = await this.dialogs.confirm({
        titleKey: 'warehouses.locations.deactivateTitle',
        messageKey: 'warehouses.locations.deactivateMessage',
        params: { code: location.code },
        confirmKey: 'warehouses.status.deactivate',
        tone: 'warning',
      });
      if (!confirmed) {
        return false;
      }
    }
    return this.save(
      this.gateway.setLocationStatus(warehouse.id, location.id, !location.isActive),
      location.isActive ? 'warehouses.locations.deactivated' : 'warehouses.locations.activated',
    );
  }

  private async save(request: Observable<unknown>, successKey: string): Promise<boolean> {
    try {
      await firstValueFrom(request);
      this.toast.success(successKey);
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
}
