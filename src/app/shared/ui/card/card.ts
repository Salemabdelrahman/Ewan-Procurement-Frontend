import { booleanAttribute, Component, input } from '@angular/core';

/** White panel of the ERP ("portlet"), with an optional title and header actions. */
@Component({
  selector: 'app-card',
  template: `
    @if (heading()) {
      <header class="header">
        <h2 class="heading">{{ heading() }}</h2>
        <ng-content select="[cardActions]" />
      </header>
    }
    <div class="body" [class.body--flush]="flush()"><ng-content /></div>
  `,
  styles: `
    :host {
      display: block;
      border-radius: var(--radius-lg);
      background: var(--color-surface);
      box-shadow: var(--shadow-md);
    }

    .header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-2);
      padding: var(--space-3) var(--space-5);
      border-block-end: 1px solid var(--color-divider);
    }

    .heading {
      font-size: var(--text-lg);
      font-weight: 700;
    }

    .body {
      padding: var(--space-5);
    }

    .body--flush {
      padding: 0;
    }
  `,
})
export class Card {
  readonly heading = input('');
  /** No padding, for tables that reach the edges. */
  readonly flush = input(false, { transform: booleanAttribute });
}
