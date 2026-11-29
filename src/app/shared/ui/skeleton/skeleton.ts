import { Component, input } from '@angular/core';

/** Placeholder with the size of the content that is loading. */
@Component({
  selector: 'app-skeleton',
  template: ``,
  styles: `
    :host {
      display: block;
      border-radius: var(--radius-sm);
      background: linear-gradient(
        90deg,
        var(--color-surface-hover) 25%,
        var(--color-surface-alt) 50%,
        var(--color-surface-hover) 75%
      );
      background-size: 200% 100%;
      animation: shimmer 1.4s linear infinite;
    }

    @keyframes shimmer {
      from {
        background-position: 200% 0;
      }

      to {
        background-position: -200% 0;
      }
    }
  `,
  host: {
    'aria-hidden': 'true',
    '[style.inline-size]': 'width()',
    '[style.block-size]': 'height()',
  },
})
export class Skeleton {
  readonly width = input('100%');
  readonly height = input('1rem');
}
