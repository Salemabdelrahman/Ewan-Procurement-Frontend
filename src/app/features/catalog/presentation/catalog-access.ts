import { computed, inject, Injectable } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { SessionStore } from '@core/auth/session-store';
import { CatalogGateway } from '../application/catalog-gateway';

/** Hides the buttons of people who may only read the catalog. The server still decides. */
@Injectable({ providedIn: 'root' })
export class CatalogAccess {
  private readonly gateway = inject(CatalogGateway);
  private readonly user = inject(SessionStore).user;

  // Asked again when another user signs in.
  private readonly access = rxResource({
    params: () => this.user()?.id,
    stream: () => this.gateway.canManage(),
  });

  /** When the question itself fails the buttons stay, and the server refuses if needed. */
  readonly canManage = computed(() =>
    this.access.hasValue() ? this.access.value() : !!this.access.error(),
  );
}
