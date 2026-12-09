import { booleanAttribute, Component, input } from '@angular/core';
import { Icon } from '../../icon/icon';
import { IconName } from '../../icon/icon-registry';

/** Icon-only button. `label` is required because the icon alone says nothing to a screen reader. */
@Component({
  selector: 'button[appIconButton]',
  imports: [Icon],
  templateUrl: './icon-button.html',
  styleUrl: './icon-button.scss',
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
