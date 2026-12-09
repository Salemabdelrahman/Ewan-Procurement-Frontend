import { Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Quantity } from '../amounts/quantity/quantity';
import { LineQuantities, outstandingQuantity } from './quantity-breakdown.model';

@Component({
  selector: 'app-quantity-breakdown',
  imports: [Quantity, TranslocoPipe],
  templateUrl: './quantity-breakdown.html',
  styleUrl: './quantity-breakdown.scss',
})
export class QuantityBreakdown {
  readonly line = input.required<LineQuantities>();
  readonly unit = input('');

  protected readonly rows = computed(() => {
    const line = this.line();
    return [
      { key: 'requested', value: line.requested },
      { key: 'reserved', value: line.reserved },
      { key: 'issued', value: line.issued },
      { key: 'purchaseDemand', value: line.purchaseDemand },
      { key: 'onOrder', value: line.onOrder },
      { key: 'received', value: line.received },
      { key: 'cancelled', value: line.cancelled },
      { key: 'outstanding', value: outstandingQuantity(line) },
    ];
  });

  protected readonly parts = computed(() => {
    const line = this.line();
    const total = line.requested || 1;
    return (['issued', 'reserved', 'cancelled'] as const).map((key) => ({
      key,
      percent: Math.min(100, (line[key] / total) * 100),
    }));
  });
}
