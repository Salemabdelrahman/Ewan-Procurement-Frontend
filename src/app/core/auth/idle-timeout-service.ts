import { DestroyRef, DOCUMENT, inject, Injectable, InjectionToken } from '@angular/core';
import { DialogRef } from '@angular/cdk/dialog';
import { environment } from '@env/environment';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { IdleWarningDialog } from './idle-warning-dialog/idle-warning-dialog';
import { SessionService } from './session-service';
import { SessionStore } from './session-store';

export const IDLE_TIMEOUT_MS = new InjectionToken<number>('IDLE_TIMEOUT_MS', {
  providedIn: 'root',
  factory: () => environment.idleTimeoutMinutes * 60_000,
});

const WARNING_MS = 60_000;
const CHECK_MS = 5_000;
const ACTIVITY = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;

/** Warns one minute before the session ends for an idle user, then signs out. */
@Injectable({ providedIn: 'root' })
export class IdleTimeoutService {
  private readonly document = inject(DOCUMENT);
  private readonly dialogs = inject(DialogService);
  private readonly session = inject(SessionService);
  private readonly store = inject(SessionStore);
  private readonly timeout = inject(IDLE_TIMEOUT_MS);
  private readonly destroyRef = inject(DestroyRef);

  private lastActivity = Date.now();
  private warning: DialogRef<boolean> | null = null;
  private started = false;

  start(): void {
    if (this.started) {
      return;
    }
    this.started = true;
    const onActivity = () => {
      if (!this.warning) {
        this.lastActivity = Date.now();
      }
    };
    ACTIVITY.forEach((type) =>
      this.document.addEventListener(type, onActivity, { passive: true, capture: true }),
    );
    // Clock comparison instead of one long timer: timers stop while the computer sleeps.
    const interval = setInterval(() => this.check(), CHECK_MS);
    this.destroyRef.onDestroy(() => {
      clearInterval(interval);
      ACTIVITY.forEach((type) => this.document.removeEventListener(type, onActivity, true));
    });
  }

  private check(): void {
    if (!this.store.isAuthenticated()) {
      this.lastActivity = Date.now();
      return;
    }
    const remaining = this.timeout - (Date.now() - this.lastActivity);
    if (remaining <= 0) {
      this.warning?.close();
      this.session.expire();
    } else if (remaining <= WARNING_MS && !this.warning) {
      this.warn();
    }
  }

  private warn(): void {
    this.warning = this.dialogs.open<boolean, number>(IdleWarningDialog, {
      data: this.lastActivity + this.timeout,
      size: 'sm',
      role: 'alertdialog',
      disableClose: true,
      autoFocus: 'first-tabbable',
    }) as DialogRef<boolean>;
    this.warning.closed.subscribe((logout) => {
      this.warning = null;
      this.lastActivity = Date.now();
      if (logout) {
        this.session.logout();
      }
    });
  }
}
