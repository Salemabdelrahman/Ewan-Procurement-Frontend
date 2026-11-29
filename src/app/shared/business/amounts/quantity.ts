import { Component, computed, inject, input } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';

/** Quantity with its unit of measure, for example `12.5 kg`. */
@Component({
  selector: 'app-quantity',
  template: `<bdi>{{ text() }}</bdi> {{ unit() }}`,
  host: { class: 'u-numeric' },
})
export class Quantity {
  readonly value = input.required<number | null>();
  readonly unit = input('');

  private readonly language = inject(TranslocoService).activeLang;
  protected readonly text = computed(() => {
    const value = this.value();
    return value === null
      ? '—'
      : new Intl.NumberFormat(`${this.language()}-u-nu-latn`, {
          maximumFractionDigits: 6,
        }).format(value);
  });
}
