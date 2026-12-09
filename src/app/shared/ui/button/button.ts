import { booleanAttribute, Component, computed, input } from '@angular/core';
import { Icon } from '../icon/icon';
import { IconName } from '../icon/icon-registry';
import { Spinner } from '../spinner/spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
export type ButtonSize = 'sm' | 'md' | 'lg';

/**
 * `<button appButton variant="primary" icon="plus">…</button>` or `<a appButton routerLink="…">`.
 * The native element stays in the template, so type, routerLink and aria attributes keep working.
 */
@Component({
  selector: 'button[appButton], a[appButton]',
  imports: [Icon, Spinner],
  templateUrl: './button.html',
  styleUrl: './button.scss',
  host: {
    class: 'btn',
    '[class]': 'classes()',
    '[class.btn--block]': 'block()',
    '[class.btn--loading]': 'loading()',
    '[attr.disabled]': 'inactive() ? "" : null',
    '[attr.aria-disabled]': 'inactive() ? "true" : null',
    '[attr.aria-busy]': 'loading() ? "true" : null',
  },
})
export class Button {
  readonly variant = input<ButtonVariant>('secondary');
  readonly size = input<ButtonSize>('md');
  readonly icon = input<IconName>();
  readonly loading = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly block = input(false, { transform: booleanAttribute });

  protected readonly inactive = computed(() => this.disabled() || this.loading());
  protected readonly classes = computed(() => `btn--${this.variant()} btn--${this.size()}`);
}
