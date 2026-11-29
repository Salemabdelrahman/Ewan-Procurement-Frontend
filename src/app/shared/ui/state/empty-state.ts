import { Component, input } from '@angular/core';
import { Icon } from '../icon/icon';
import { IconName } from '../icon/icon-registry';

/** Nothing to show. Project a button to offer the next step. */
@Component({
  selector: 'app-empty-state',
  imports: [Icon],
  template: `
    <span class="icon"><app-icon [name]="icon()" [size]="32" /></span>
    <p class="heading">{{ heading() }}</p>
    @if (message()) {
      <p class="message">{{ message() }}</p>
    }
    <div class="actions"><ng-content /></div>
  `,
  styles: `
    :host {
      display: grid;
      justify-items: center;
      gap: var(--space-2);
      padding: var(--space-10) var(--space-4);
      text-align: center;
    }

    .icon {
      display: grid;
      width: 4.5rem;
      height: 4.5rem;
      place-items: center;
      border-radius: 50%;
      background: var(--color-primary-soft-strong);
      color: var(--color-primary);
    }

    .heading {
      color: var(--color-title);
      font-size: var(--text-lg);
      font-weight: 700;
    }

    .message {
      max-width: 30rem;
      color: var(--color-text-muted);
    }

    .actions:empty {
      display: none;
    }

    .actions {
      margin-block-start: var(--space-2);
    }
  `,
})
export class EmptyState {
  readonly icon = input<IconName>('empty');
  readonly heading = input.required<string>();
  readonly message = input('');
}
