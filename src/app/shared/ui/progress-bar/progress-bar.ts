import { Component, computed, input } from '@angular/core';

/** Without a value it shows that something is running; with a value it shows how far it is. */
@Component({
  selector: 'app-progress-bar',
  template: `
    <div
      class="bar"
      [class.bar--indeterminate]="value() === null"
      [style.inline-size.%]="percent()"
    ></div>
  `,
  styles: `
    :host {
      display: block;
      height: 0.25rem;
      overflow: hidden;
      border-radius: var(--radius-pill);
      background: var(--color-primary-soft-strong);
    }

    .bar {
      height: 100%;
      border-radius: inherit;
      background: var(--color-primary);
      transition: inline-size var(--duration-base);
    }

    .bar--indeterminate {
      inline-size: 40%;
      animation: slide 1.1s ease-in-out infinite;
    }

    @keyframes slide {
      from {
        margin-inline-start: -40%;
      }

      to {
        margin-inline-start: 100%;
      }
    }
  `,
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
