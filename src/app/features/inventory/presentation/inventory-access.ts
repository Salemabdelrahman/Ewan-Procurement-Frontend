import { computed, inject, Injectable } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { SessionStore } from '@core/auth/session-store';
import { InventoryGateway } from '../application/inventory-gateway';

@Injectable({ providedIn: 'root' })
export class InventoryAccess {
  private readonly gateway = inject(InventoryGateway);
  private readonly session = inject(SessionStore);

  private readonly access = rxResource({
    params: () => this.session.user()?.id,
    stream: () => this.gateway.canOpenBalances(),
  });

  readonly canOpenBalances = computed(() =>
    this.access.hasValue() ? this.access.value() : !!this.access.error(),
  );
}
