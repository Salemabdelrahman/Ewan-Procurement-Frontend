import { Component, input } from '@angular/core';
import { Breadcrumb, Crumb } from '../breadcrumb/breadcrumb';

/** Top of every page: breadcrumb, title and actions. */
@Component({
  selector: 'app-page-header',
  imports: [Breadcrumb],
  template: `
    @if (crumbs().length) {
      <app-breadcrumb [items]="crumbs()" />
    }
    <div class="row">
      <div class="texts">
        <h1>{{ heading() }}</h1>
        @if (subheading()) {
          <p>{{ subheading() }}</p>
        }
      </div>
      <div class="actions"><ng-content /></div>
    </div>
  `,
  styles: `
    :host {
      display: block;
      margin-block-end: var(--space-5);
    }

    .row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
    }

    .texts {
      min-width: 0;
    }

    h1 {
      font-size: 1.3rem;
      font-weight: 700;
      overflow-wrap: anywhere;
    }

    p {
      color: var(--color-text-muted);
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }
  `,
})
export class PageHeader {
  readonly heading = input.required<string>();
  readonly subheading = input('');
  readonly crumbs = input<readonly Crumb[]>([]);
}
