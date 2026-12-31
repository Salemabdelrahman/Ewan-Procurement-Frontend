import { computed, inject, Injectable } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { SessionStore } from '@core/auth/session-store';
import { WarehouseGateway } from '../application/warehouse-gateway';

@Injectable({ providedIn: 'root' })
export class WarehouseAccess {
  private readonly gateway = inject(WarehouseGateway);
  private readonly session = inject(SessionStore);

  private readonly access = rxResource({
    params: () => this.session.user()?.id,
    stream: () => this.gateway.canManage(),
  });

  readonly canManage = computed(() =>
    this.access.hasValue() ? this.access.value() : !!this.access.error(),
  );
}
