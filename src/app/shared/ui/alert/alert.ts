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
  templateUrl: './alert.html',
  styleUrl: './alert.scss',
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
