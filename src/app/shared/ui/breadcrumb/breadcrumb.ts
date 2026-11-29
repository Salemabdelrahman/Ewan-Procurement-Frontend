import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Icon } from '../icon/icon';

export interface Crumb {
  readonly label: string;
  /** The current page has no link. */
  readonly link?: string;
}

@Component({
  selector: 'app-breadcrumb',
  imports: [Icon, RouterLink, TranslocoPipe],
  template: `
    <nav [attr.aria-label]="'ui.breadcrumb' | transloco">
      <ol>
        @for (crumb of items(); track $index) {
          <li>
            @if (crumb.link && !$last) {
              <a [routerLink]="crumb.link">{{ crumb.label }}</a>
              <app-icon class="u-flip-rtl" name="chevron-right" [size]="14" />
            } @else {
              <span aria-current="page">{{ crumb.label }}</span>
            }
          </li>
        }
      </ol>
    </nav>
  `,
  styles: `
    ol,
    li {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-1);
      color: var(--color-text-muted);
      font-size: var(--text-sm);
    }

    a {
      color: inherit;
      text-decoration: none;
    }

    a:hover {
      color: var(--color-primary);
      text-decoration: underline;
    }
  `,
})
export class Breadcrumb {
  readonly items = input.required<readonly Crumb[]>();
}
