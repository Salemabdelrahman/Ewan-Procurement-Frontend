import { computed, inject, Injectable } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { SessionStore } from '@core/auth/session-store';
import { SupplierGateway } from '../application/supplier-gateway';

@Injectable({ providedIn: 'root' })
export class SupplierAccess {
  private readonly gateway = inject(SupplierGateway);
  private readonly session = inject(SessionStore);

  private readonly access = rxResource({
    params: () => this.session.user()?.id,
    stream: () => this.gateway.canManage(),
  });

  readonly canManage = computed(() =>
    this.access.hasValue() ? this.access.value() : !!this.access.error(),
  );

  isMine(userId: string): boolean {
    return userId === this.session.user()?.id;
  }
}
