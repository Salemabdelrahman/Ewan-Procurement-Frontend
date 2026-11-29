import { Component, DOCUMENT, effect, ElementRef, inject, input, viewChild } from '@angular/core';
import { IconName, ICONS } from './icon-registry';

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/** Decorative icon. Put the accessible name on the button or link around it. */
@Component({
  selector: 'app-icon',
  template: `
    <svg
      #svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      [attr.width]="size()"
      [attr.height]="size()"
    ></svg>
  `,
  styles: `
    :host {
      display: inline-grid;
      flex: none;
      place-items: center;
    }
  `,
  host: { 'aria-hidden': 'true' },
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly size = input(18);

  private readonly svg = viewChild.required<ElementRef<SVGElement>>('svg');

  constructor() {
    const document = inject(DOCUMENT);
    effect(() => {
      const shapes = ICONS[this.name()].map(([tag, attributes]) => {
        const shape = document.createElementNS(SVG_NAMESPACE, tag);
        Object.entries(attributes).forEach(([key, value]) =>
          shape.setAttribute(key, String(value)),
        );
        return shape;
      });
      this.svg().nativeElement.replaceChildren(...shapes);
    });
  }
}
