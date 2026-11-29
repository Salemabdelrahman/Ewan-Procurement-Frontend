import { Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-spinner',
  imports: [TranslocoPipe],
  template: `
    <span class="ring" [style.width.px]="size()" [style.height.px]="size()"></span>
    <span class="u-visually-hidden">{{ 'common.loading' | transloco }}</span>
  `,
  styles: `
    :host {
      display: inline-grid;
      place-items: center;
    }

    .ring {
      border: 2px solid color-mix(in srgb, currentcolor 25%, transparent);
      border-block-start-color: currentcolor;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
      to {
        transform: rotate(1turn);
      }
    }
  `,
  host: { role: 'status' },
})
export class Spinner {
  readonly size = input(20);
}
