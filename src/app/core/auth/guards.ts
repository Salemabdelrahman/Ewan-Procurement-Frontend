import { inject } from '@angular/core';
import { CanActivateFn, CanDeactivateFn, Router } from '@angular/router';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { SessionStore } from './session-store';

const HOME_URL = '/dashboard';

/** Signed-in users only. */
export const authGuard: CanActivateFn = (_route, state) =>
  inject(SessionStore).isAuthenticated() ||
  inject(Router).createUrlTree(['/login'], {
    queryParams: state.url === HOME_URL ? {} : { returnUrl: state.url },
  });

/** Login pages: a signed-in user goes to the home page. */
export const guestGuard: CanActivateFn = () =>
  !inject(SessionStore).isAuthenticated() || inject(Router).createUrlTree(['/']);

export function permissionGuard(permission: string): CanActivateFn {
  return () =>
    inject(SessionStore).hasPermission(permission) || inject(Router).createUrlTree(['/forbidden']);
}

/** Implemented by pages with a form. */
export interface HasUnsavedChanges {
  hasUnsavedChanges(): boolean;
}

export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (page) =>
  !page.hasUnsavedChanges() ||
  inject(DialogService).confirm({
    titleKey: 'ui.unsaved.title',
    messageKey: 'ui.unsaved.message',
    confirmKey: 'ui.unsaved.leave',
    cancelKey: 'ui.unsaved.stay',
    tone: 'danger',
  });
