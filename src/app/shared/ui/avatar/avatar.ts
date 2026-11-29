import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-avatar',
  template: `{{ initials() }}`,
  styles: `
    :host {
      display: inline-grid;
      width: 2.25rem;
      height: 2.25rem;
      flex: none;
      place-items: center;
      border-radius: 50%;
      background: var(--color-primary-soft-strong);
      color: var(--color-primary);
      font-size: var(--text-sm);
      font-weight: 700;
    }
  `,
  host: { 'aria-hidden': 'true' },
})
export class Avatar {
  readonly name = input.required<string>();

  protected readonly initials = computed(() =>
    this.name()
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      // A thin separator stops two Arabic initials from joining into one shape.
      .map((word) => word.charAt(0).toUpperCase())
      .join('‌'),
  );
}
