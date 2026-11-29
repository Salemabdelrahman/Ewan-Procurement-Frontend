import { Component, input } from '@angular/core';
import { Tone } from '@shared/models/tone';

@Component({
  selector: 'app-badge',
  template: `<ng-content />`,
  styles: `
    :host {
      --accent: var(--color-neutral-accent);

      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      padding: 0.0625rem var(--space-3);
      border-radius: var(--radius-pill);
      background: var(--color-neutral-soft);
      color: var(--color-neutral-text);
      font-size: var(--text-xs);
      font-weight: 600;
      line-height: 1.7;
      white-space: nowrap;
    }

    :host::before {
      width: 0.4375rem;
      height: 0.4375rem;
      flex: none;
      border-radius: 50%;
      background: var(--accent);
      content: '';
    }

    :host(.brand) {
      --accent: var(--color-primary);

      background: var(--color-primary-soft-strong);
      color: var(--color-primary-active);
    }

    :host(.info) {
      --accent: var(--color-info-accent);

      background: var(--color-info-soft);
      color: var(--color-info-text);
    }

    :host(.success) {
      --accent: var(--color-success-accent);

      background: var(--color-success-soft);
      color: var(--color-success-text);
    }

    :host(.warning) {
      --accent: var(--color-warning-accent);

      background: var(--color-warning-soft);
      color: var(--color-warning-text);
    }

    :host(.danger) {
      --accent: var(--color-danger-accent);

      background: var(--color-danger-soft);
      color: var(--color-danger-text);
    }
  `,
  host: { '[class]': 'tone()' },
})
export class Badge {
  readonly tone = input<Tone>('neutral');
}
