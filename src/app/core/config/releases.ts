import { inject, InjectionToken } from '@angular/core';
import { CanMatchFn } from '@angular/router';
import { environment } from '@env/environment';
import { Release } from '@env/environment.model';

export type { Release };

/** Releases that are switched on. A rollout switch; permissions are checked separately. */
export const ENABLED_RELEASES = new InjectionToken<readonly Release[]>('ENABLED_RELEASES', {
  providedIn: 'root',
  factory: () => environment.releases,
});

/** Hides the routes of a module until its release is enabled. */
export function releaseGuard(release: Release): CanMatchFn {
  return () => inject(ENABLED_RELEASES).includes(release);
}
