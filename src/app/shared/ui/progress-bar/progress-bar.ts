import { Component, computed, input } from '@angular/core';

/** Without a value it shows that something is running; with a value it shows how far it is. */
@Component({
  selector: 'app-progress-bar',
  templateUrl: './progress-bar.html',
  styleUrl: './progress-bar.scss',
  host: {
    role: 'progressbar',
    'aria-valuemin': '0',
    'aria-valuemax': '100',
    '[attr.aria-valuenow]': 'value()',
    '[attr.aria-label]': 'label()',
  },
})
export class ProgressBar {
  readonly value = input<number | null>(null);
  readonly label = input.required<string>();

  protected readonly percent = computed(() => {
    const value = this.value();
    return value === null ? null : Math.min(100, Math.max(0, value));
  });
}
