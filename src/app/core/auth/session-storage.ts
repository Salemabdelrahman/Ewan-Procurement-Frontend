import { Injectable } from '@angular/core';
import { Session } from './session.model';

const KEY = 'ewan.procurement.session';

/**
 * "Remember me" keeps the session in localStorage, otherwise it ends with the tab.
 * Replace this class if the backend moves to HttpOnly cookies; nothing else reads the storage.
 */
@Injectable({ providedIn: 'root' })
export class SessionStorage {
  read(): Session | null {
    for (const storage of this.storages()) {
      const value = storage.getItem(KEY);
      if (value) {
        try {
          const session = JSON.parse(value) as Partial<Session>;
          if (session.accessToken && session.user?.permissions) {
            return session as Session;
          }
        } catch {
          storage.removeItem(KEY);
        }
      }
    }
    return null;
  }

  write(session: Session, remember: boolean): void {
    this.clear();
    const [local, tab] = this.storages();
    (remember ? local : tab)?.setItem(KEY, JSON.stringify(session));
  }

  isRemembered(): boolean {
    const [local] = this.storages();
    return local?.getItem(KEY) != null;
  }

  clear(): void {
    this.storages().forEach((storage) => storage.removeItem(KEY));
  }

  /** True when the event says another tab signed in or out. */
  isSessionEvent(event: StorageEvent): boolean {
    return event.key === KEY || event.key === null;
  }

  private storages(): Storage[] {
    try {
      return [localStorage, sessionStorage];
    } catch {
      return [];
    }
  }
}
