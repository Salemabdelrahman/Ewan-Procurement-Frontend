import { Component, computed, inject, input } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';

/** Amount with its currency. Latin digits in both languages, like the other ERP screens. */
@Component({
  selector: 'app-money',
  templateUrl: './money.html',
  host: { class: 'u-numeric' },
})
export class Money {
  readonly amount = input.required<number | null>();
  readonly currency = input('SAR');

  private readonly language = inject(TranslocoService).activeLang;
  protected readonly text = computed(() => {
    const amount = this.amount();
    return amount === null
      ? '—'
      : new Intl.NumberFormat(`${this.language()}-u-nu-latn`, {
          style: 'currency',
          currency: this.currency(),
          currencyDisplay: this.language() === 'ar' ? 'symbol' : 'code',
        }).format(amount);
  });
}
