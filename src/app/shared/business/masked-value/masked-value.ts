import { booleanAttribute, Component, computed, input, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconButton } from '@shared/ui/button/icon-button/icon-button';
import { groupByFour, maskValue } from './mask-value';

/**
 * IBAN and similar values. Hidden until the user asks.
 * Display only: the server must not send the full value to users who may not see it.
 */
@Component({
  selector: 'app-masked-value',
  imports: [IconButton, TranslocoPipe],
  templateUrl: './masked-value.html',
  styleUrl: './masked-value.scss',
})
export class MaskedValue {
  readonly value = input.required<string>();
  readonly revealable = input(false, { transform: booleanAttribute });

  protected readonly revealed = signal(false);
  protected readonly text = computed(() =>
    groupByFour(this.revealed() ? this.value().replace(/\s+/g, '') : maskValue(this.value())),
  );
}
