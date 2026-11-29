import { booleanAttribute, Component, input } from '@angular/core';
import { Icon } from '../icon/icon';
import { IconName } from '../icon/icon-registry';

/** Icon-only button. `label` is required because the icon alone says nothing to a screen reader. */
@Component({
  selector: 'button[appIconButton]',
  imports: [Icon],
  template: `<app-icon [name]="icon()" [size]="iconSize()" [class.u-flip-rtl]="flipRtl()" />`,
  styles: `
    :host {
      display: inline-grid;
      width: 2.25rem;
      height: 2.25rem;
      flex: none;
      place-items: center;
      padding: 0;
      border: 0;
      border-radius: var(--radius-md);
      background: transparent;
      color: var(--color-icon);
      cursor: pointer;
      transition: background-color var(--duration-fast);
    }

    :host(:hover) {
      background: var(--color-surface-hover);
    }

    :host(:disabled) {
      opacity: 0.45;
      cursor: not-allowed;
    }

    :host(.danger) {
      color: var(--color-danger-text);
    }

    :host(.danger:hover) {
      background: var(--color-danger-soft);
    }
  `,
  host: {
    type: 'button',
    '[attr.aria-label]': 'label()',
    '[title]': 'label()',
    '[class.danger]': 'danger()',
  },
})
export class IconButton {
  readonly icon = input.required<IconName>();
  readonly label = input.required<string>();
  readonly iconSize = input(18);
  readonly danger = input(false, { transform: booleanAttribute });
  readonly flipRtl = input(false, { transform: booleanAttribute });
}
