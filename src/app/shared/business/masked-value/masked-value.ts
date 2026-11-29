import { booleanAttribute, Component, computed, input, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconButton } from '@shared/ui/button/icon-button';
import { groupByFour, maskValue } from './mask-value';

/**
 * IBAN and similar values. Hidden until the user asks.
 * Display only: the server must not send the full value to users who may not see it.
 */
@Component({
  selector: 'app-masked-value',
  imports: [IconButton, TranslocoPipe],
  template: `
    <span class="u-ltr u-numeric">{{ text() }}</span>
    @if (revealable()) {
      <button
        appIconButton
        [icon]="revealed() ? 'eye-off' : 'eye'"
        [iconSize]="16"
        [label]="(revealed() ? 'ui.masked.hide' : 'ui.masked.show') | transloco"
        [attr.aria-pressed]="revealed()"
        (click)="revealed.set(!revealed())"
      ></button>
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: var(--space-1);
    }
  `,
})
export class MaskedValue {
  readonly value = input.required<string>();
  readonly revealable = input(false, { transform: booleanAttribute });

  protected readonly revealed = signal(false);
  protected readonly text = computed(() =>
    groupByFour(this.revealed() ? this.value().replace(/\s+/g, '') : maskValue(this.value())),
  );
}
