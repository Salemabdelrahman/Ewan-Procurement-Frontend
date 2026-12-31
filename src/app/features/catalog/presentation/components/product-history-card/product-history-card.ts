import { Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Card } from '@shared/ui/card/card';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { CatalogGateway } from '../../../application/catalog-gateway';
import {
  ACCOUNT_PURPOSE_KEYS,
  CATALOG_STATUS_KEYS,
  HistoryEntry,
  localName,
  PRODUCT_TYPE_KEYS,
  UnitOfMeasure,
} from '../../../domain/catalog.model';
import { formatDateTime } from '../../format-date-time';
import { lastResult } from '../../last-result';

type HistoryColumn = 'at' | 'action' | 'changes' | 'user';

/** Fields whose value is a number from a fixed list: where its names are, and the key of each. */
const CODED: Readonly<Record<string, { prefix: string; keys: Readonly<Record<number, string>> }>> =
  {
    status: { prefix: 'catalog.status.', keys: CATALOG_STATUS_KEYS },
    type: { prefix: 'catalog.types.', keys: PRODUCT_TYPE_KEYS },
    purpose: { prefix: 'catalog.accounts.purposes.', keys: ACCOUNT_PURPOSE_KEYS },
  };

/** Saved by the server for its own use; they mean nothing to the reader. */
const INTERNAL = new Set(['id', 'productId', 'effectiveFromUtc', 'configuredBy']);

/** Who changed the product, when, and the value before and after. */
@Component({
  selector: 'app-product-history-card',
  imports: [Card, DataTable, DataTableCell, TranslocoPipe],
  templateUrl: './product-history-card.html',
  styles: `
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .before {
      color: var(--color-text-muted);
      text-decoration: line-through;
    }
  `,
})
export class ProductHistoryCard {
  readonly productId = input.required<string>();
  readonly units = input.required<readonly UnitOfMeasure[]>();
  /** A new number makes the card read the list again. */
  readonly version = input(0);

  private readonly gateway = inject(CatalogGateway);
  private readonly i18n = inject(TranslocoService);

  protected readonly history = rxResource({
    params: () => ({ id: this.productId(), version: this.version() }),
    stream: ({ params }) => this.gateway.history(params.id),
  });
  private readonly warehouses = rxResource({ stream: () => this.gateway.warehouses() });
  protected readonly rows = computed(() =>
    (this.history.hasValue() ? this.history.value() : []).map((entry) => ({
      ...entry,
      changes: entry.changes.filter((change) => !INTERNAL.has(change.field)),
    })),
  );
  /** Points from the old value to the new one in both directions of reading. */
  protected readonly arrow = computed(() => (this.i18n.activeLang() === 'en' ? '→' : '←'));
  protected readonly rowKey = (row: HistoryEntry): number => row.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<HistoryColumn, string>>): readonly ColumnDef<HistoryEntry>[] => [
      { key: 'at', header: headers.at, value: (row) => formatDateTime(row.at), width: '10rem' },
      { key: 'action', header: headers.action },
      { key: 'changes', header: headers.changes, wrap: true },
      { key: 'user', header: headers.user, value: (row) => row.userId, width: '8rem' },
    ],
  );

  /** Turns the number or id the server saved into the name people know. */
  protected show(field: string, value: string | null): string {
    if (!value) {
      return '—';
    }
    if (value === 'true' || value === 'false') {
      return this.i18n.translate(value === 'true' ? 'common.yes' : 'common.no');
    }
    if (field in CODED) {
      const { prefix, keys } = CODED[field];
      const key = keys[Number(value)];
      return key ? this.i18n.translate(prefix + key) : value;
    }
    if (field === 'uomId') {
      const unit = this.units().find((item) => item.id === value);
      return unit ? localName(unit, this.i18n.activeLang()) : value;
    }
    if (field === 'warehouseId' && this.warehouses.hasValue()) {
      return this.warehouses.value().find((item) => item.id === value)?.name ?? value;
    }
    return value;
  }
}
