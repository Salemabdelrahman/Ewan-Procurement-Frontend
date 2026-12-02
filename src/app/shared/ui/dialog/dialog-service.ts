import { ComponentType, GlobalPositionStrategy, Overlay } from '@angular/cdk/overlay';
import { Dialog, DialogConfig, DialogRef } from '@angular/cdk/dialog';
import { DestroyRef, inject, Injectable } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter, firstValueFrom } from 'rxjs';
import type { ConfirmOptions } from './confirm-dialog/confirm-dialog';
import type { ConflictChoice } from './conflict-dialog/conflict-dialog';
import type { ReasonOptions } from './reason-dialog/reason-dialog';

export type DialogSize = 'sm' | 'md' | 'lg' | 'full';

export interface OpenOptions<D> {
  readonly data?: D;
  readonly size?: DialogSize;
  /** Esc and backdrop do not close it. Use for forms with unsaved input. */
  readonly disableClose?: boolean;
  readonly role?: 'dialog' | 'alertdialog';
  /**
   * What gets the focus: the dialog itself (default), the element marked `cdkFocusInitial`,
   * or a CSS selector such as the first field of a form.
   */
  readonly autoFocus?: 'dialog' | 'first-tabbable' | (string & {});
}

/**
 * The only way to open a popup. Focus trap, Esc, focus restore and aria come from the CDK.
 * The ready-made dialogs load on first use, so they cost nothing at start-up.
 */
@Injectable({ providedIn: 'root' })
export class DialogService {
  private readonly dialog = inject(Dialog);
  private readonly overlay = inject(Overlay);

  constructor() {
    // The CDK closes dialogs on Back / Forward only. A popup that belongs to one page must not
    // stay open over the next one, so close them once a router navigation has completed.
    const subscription = inject(Router, { optional: true })
      ?.events.pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => this.closeAll());
    inject(DestroyRef).onDestroy(() => subscription?.unsubscribe());
  }

  open<R = unknown, D = unknown, C = unknown>(
    component: ComponentType<C>,
    options: OpenOptions<D> = {},
  ): DialogRef<R, C> {
    return this.dialog.open<R, D, C>(component, {
      ...this.baseConfig<D, R, C>(options),
      panelClass: ['app-dialog-panel', `app-dialog-panel--${options.size ?? 'md'}`],
    });
  }

  /** Side sheet attached to the end edge of the page (left in Arabic, right in English). */
  drawer<R = unknown, D = unknown, C = unknown>(
    component: ComponentType<C>,
    options: Omit<OpenOptions<D>, 'size'> = {},
  ): DialogRef<R, C> {
    return this.dialog.open<R, D, C>(component, {
      ...this.baseConfig<D, R, C>(options),
      panelClass: 'app-drawer-panel',
      positionStrategy: this.endPosition(),
    });
  }

  async confirm(options: ConfirmOptions): Promise<boolean> {
    const { ConfirmDialog } = await import('./confirm-dialog/confirm-dialog');
    const ref = this.open<boolean>(ConfirmDialog, {
      data: options,
      size: 'sm',
      role: 'alertdialog',
      autoFocus: 'first-tabbable',
    });
    return (await firstValueFrom(ref.closed)) ?? false;
  }

  /** Resolves with the written reason, or `null` when the user cancels. */
  async askReason(options: ReasonOptions): Promise<string | null> {
    const { ReasonDialog } = await import('./reason-dialog/reason-dialog');
    const ref = this.open<string>(ReasonDialog, {
      data: options,
      size: 'sm',
      autoFocus: 'textarea',
    });
    return (await firstValueFrom(ref.closed)) ?? null;
  }

  async resolveConflict(): Promise<ConflictChoice> {
    const { ConflictDialog } = await import('./conflict-dialog/conflict-dialog');
    const ref = this.open<ConflictChoice>(ConflictDialog, { size: 'sm', role: 'alertdialog' });
    return (await firstValueFrom(ref.closed)) ?? 'stay';
  }

  closeAll(): void {
    this.dialog.closeAll();
  }

  private baseConfig<D, R, C>(options: OpenOptions<D>): DialogConfig<D, DialogRef<R, C>> {
    return {
      data: options.data,
      role: options.role ?? 'dialog',
      disableClose: options.disableClose ?? false,
      backdropClass: 'app-backdrop',
      ariaModal: true,
      autoFocus: options.autoFocus ?? 'dialog',
    };
  }

  private endPosition(): GlobalPositionStrategy {
    return this.overlay.position().global().top('0').end('0');
  }
}
