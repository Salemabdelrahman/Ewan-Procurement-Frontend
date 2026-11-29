import { Component, computed, input } from '@angular/core';
import { Icon } from '../icon/icon';
import { IconName } from '../icon/icon-registry';

export type AlertTone = 'info' | 'success' | 'warning' | 'danger';

const ICON: Record<AlertTone, IconName> = {
  info: 'info',
  success: 'success',
  warning: 'warning',
  danger: 'error',
};

/** Message that stays on the page. For a message that disappears use ToastService. */
@Component({
  selector: 'app-alert',
  imports: [Icon],
  template: `
    <app-icon [name]="icon()" [size]="20" />
    <div class="content">
      @if (heading()) {
        <p class="heading">{{ heading() }}</p>
      }
      <ng-content />
    </div>
  `,
  styles: `
    :host {
      display: flex;
      align-items: flex-start;
      gap: var(--space-3);
      padding: var(--space-3) var(--space-4);
      border: 1px solid color-mix(in srgb, currentcolor 25%, transparent);
      border-radius: var(--radius-md);
      background: var(--color-info-soft);
      color: var(--color-info-text);
    }

    :host(.success) {
      background: var(--color-success-soft);
      color: var(--color-success-text);
    }

    :host(.warning) {
      background: var(--color-warning-soft);
      color: var(--color-warning-text);
    }

    :host(.danger) {
      background: var(--color-danger-soft);
      color: var(--color-danger-text);
    }

    app-icon {
      margin-block-start: 0.125rem;
    }

    .content {
      flex: 1;
      min-width: 0;
    }

    .heading {
      font-weight: 700;
    }
  `,
  host: {
    '[class]': 'tone()',
    '[attr.role]': 'tone() === "danger" ? "alert" : "status"',
  },
})
export class Alert {
  readonly tone = input<AlertTone>('info');
  readonly heading = input('');

  protected readonly icon = computed(() => ICON[this.tone()]);
}
