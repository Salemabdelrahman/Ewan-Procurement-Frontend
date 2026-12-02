import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '../button/button';
import { IconName } from '../icon/icon-registry';
import { EmptyState } from '../state/empty-state/empty-state';

/** Full page for 403, 404, 500 and modules that are not built yet. Inputs come from route data. */
@Component({
  selector: 'app-status-page',
  imports: [Button, EmptyState, RouterLink, TranslocoPipe],
  templateUrl: './status-page.html',
  styleUrl: './status-page.scss',
})
export class StatusPage {
  // The router binds `undefined` when the route data has no icon, so a default value is not enough.
  readonly icon = input<IconName, IconName | undefined>('not-found', {
    transform: (icon) => icon ?? 'not-found',
  });
  readonly titleKey = input.required<string>();
  readonly messageKey = input.required<string>();
}
