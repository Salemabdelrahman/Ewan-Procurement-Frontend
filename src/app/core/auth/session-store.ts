import { computed, inject, Injectable, signal } from '@angular/core';
import { SessionStorage } from './session-storage';
import { Session } from './session.model';

/** Who is signed in. Read-only for features; only SessionService and the login flow change it. */
@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly storage = inject(SessionStorage);
  private readonly session = signal<Session | null>(this.storage.read());

  readonly user = computed(() => this.session()?.user ?? null);
  readonly accessToken = computed(() => this.session()?.accessToken ?? null);
  readonly refreshToken = computed(() => this.session()?.refreshToken ?? null);
  readonly isAuthenticated = computed(() => this.session() !== null);
  private readonly permissions = computed(() => new Set(this.user()?.permissions));

  private readonly denied = signal<ReadonlySet<string>>(new Set());

  /** Controls what is displayed. The server checks every command again. */
  hasPermission(permission: string): boolean {
    return permission.startsWith('PUR-')
      ? !this.denied().has(permission)
      : this.permissions().has(permission);
  }

  restrict(codes: readonly string[]): void {
    this.denied.set(new Set(codes));
  }

  start(session: Session, remember: boolean): void {
    this.storage.write(session, remember);
    this.session.set(session);
  }

  /** New tokens for the same login; keeps the "remember me" choice. */
  renew(session: Session): void {
    this.start(session, this.storage.isRemembered());
  }

  clear(): void {
    this.storage.clear();
    this.session.set(null);
  }

  /** Another tab changed the stored session. */
  syncFromStorage(): void {
    this.session.set(this.storage.read());
  }
}
