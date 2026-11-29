import { Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Quantity } from '../amounts/quantity';
import { LineQuantities, outstandingQuantity } from './quantity-breakdown.model';

@Component({
  selector: 'app-quantity-breakdown',
  imports: [Quantity, TranslocoPipe],
  template: `
    <div class="bar" aria-hidden="true">
      @for (part of parts(); track part.key) {
        <span [class]="part.key" [style.inline-size.%]="part.percent"></span>
      }
    </div>
    <dl>
      @for (row of rows(); track row.key) {
        <div class="row">
          <dt>
            <span [class]="'dot ' + row.key" aria-hidden="true"></span>
            {{ 'quantity.' + row.key | transloco }}
          </dt>
          <dd><app-quantity [value]="row.value" [unit]="unit()" /></dd>
        </div>
      }
    </dl>
  `,
  styles: `
    :host {
      display: block;
    }

    .bar {
      display: flex;
      height: 0.5rem;
      margin-block-end: var(--space-3);
      overflow: hidden;
      border-radius: var(--radius-pill);
      background: var(--color-surface-hover);
    }

    dl {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
      gap: var(--space-3);
    }

    dt {
      display: flex;
      align-items: center;
      gap: var(--space-1);
      color: var(--color-text-muted);
      font-size: var(--text-xs);
    }

    dd {
      font-weight: 700;
    }

    .dot {
      width: 0.5rem;
      height: 0.5rem;
      border-radius: 50%;
      background: var(--color-border);
    }

    .bar .issued,
    .dot.issued {
      background: var(--color-success-accent);
    }

    .bar .reserved,
    .dot.reserved {
      background: var(--color-info-accent);
    }

    .bar .cancelled,
    .dot.cancelled {
      background: var(--color-neutral-accent);
    }

    .dot.outstanding {
      background: var(--color-primary);
    }
  `,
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
