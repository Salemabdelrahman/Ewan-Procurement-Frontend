import { DOCUMENT, inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { ToastService } from '@shared/ui/toast/toast-service';
import { catchError, defer, EMPTY, finalize, Observable, share, tap, throwError } from 'rxjs';
import { AppError } from '../errors/app-error';
import { AuthGateway } from './auth-gateway';
import { SessionStorage } from './session-storage';
import { SessionStore } from './session-store';
import { Session } from './session.model';

/** Ends and renews the session. */
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly gateway = inject(AuthGateway);
  private readonly store = inject(SessionStore);
  private readonly storage = inject(SessionStorage);
  private readonly router = inject(Router);
  private readonly dialogs = inject(DialogService);
  private readonly toasts = inject(ToastService);
  private refreshing: Observable<Session> | null = null;

  constructor() {
    inject(DOCUMENT).defaultView?.addEventListener('storage', (event) => this.onStorage(event));
  }

  logout(): void {
    // The local session ends even when the server cannot be reached.
    this.gateway
      .logout()
      .pipe(catchError(() => EMPTY))
      .subscribe();
    this.leave();
  }

  /** The server rejected the session, or the user was idle for too long. */
  expire(): void {
    if (this.store.isAuthenticated()) {
      this.toasts.warning('errors.sessionExpired');
      this.leave(this.router.url);
    }
  }

  /** Parallel 401 answers share one refresh call. */
  refresh(): Observable<Session> {
    return defer(() => {
      const token = this.store.refreshToken();
      if (!token) {
        return throwError(() => new AppError({ kind: 'unauthenticated', status: 401 }));
      }
      this.refreshing ??= this.gateway.refresh(token).pipe(
        tap((session) => this.store.renew(session)),
        finalize(() => (this.refreshing = null)),
        share(),
      );
      return this.refreshing;
    });
  }

  private leave(returnUrl?: string): void {
    this.store.clear();
    this.dialogs.closeAll();
    void this.router.navigate(['/login'], {
      queryParams: returnUrl && returnUrl !== '/' ? { returnUrl } : {},
    });
  }

  private onStorage(event: StorageEvent): void {
    if (!this.storage.isSessionEvent(event)) {
      return;
    }
    const before = this.store.user()?.id;
    this.store.syncFromStorage();
    const after = this.store.user()?.id;
    if (before && !after) {
      this.leave();
    } else if (before && after && before !== after) {
      // Another user signed in from a second tab; never mix two users' data.
      this.dialogs.closeAll();
      void this.router.navigateByUrl('/');
    }
  }
}
