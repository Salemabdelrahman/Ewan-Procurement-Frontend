import { booleanAttribute, Component, computed, inject, input, output } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { ToastService } from '@shared/ui/toast/toast-service';
import { CatalogGateway } from '../../../application/catalog-gateway';
import { ACCOUNT_PURPOSE_KEYS, AccountMapping } from '../../../domain/catalog.model';
import { CatalogAccess } from '../../catalog-access';
import { formatDateTime } from '../../format-date-time';
import { lastResult } from '../../last-result';
import {
  AccountMappingDialog,
  AccountMappingDialogData,
} from '../account-mapping-dialog/account-mapping-dialog';

type AccountColumn = 'purpose' | 'accountCode' | 'costCenter' | 'effectiveFrom';

/** Finance accounts used when the product is bought, stored or spent. */
@Component({
  selector: 'app-product-accounts-card',
  imports: [Alert, Button, Card, DataTable, DataTableCell, TranslocoPipe],
  templateUrl: './product-accounts-card.html',
})
export class ProductAccountsCard {
  readonly productId = input.required<string>();
  /** The server accepts accounts for active products only. */
  readonly active = input(false, { transform: booleanAttribute });

  /** An account was added or replaced. */
  readonly changed = output();

  private readonly gateway = inject(CatalogGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);
  protected readonly canManage = inject(CatalogAccess).canManage;

  protected readonly mappings = rxResource({
    params: () => this.productId(),
    stream: ({ params }) => this.gateway.accountMappings(params),
  });
  protected readonly rows = computed(() => (this.mappings.hasValue() ? this.mappings.value() : []));
  protected readonly purposeKeys = ACCOUNT_PURPOSE_KEYS;
  protected readonly rowKey = (row: AccountMapping): string => row.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<AccountColumn, string>>): readonly ColumnDef<AccountMapping>[] => [
      { key: 'purpose', header: headers.purpose },
      { key: 'accountCode', header: headers.accountCode, value: (row) => row.accountCode },
      { key: 'costCenter', header: headers.costCenter, value: (row) => row.costCenter ?? '—' },
      {
        key: 'effectiveFrom',
        header: headers.effectiveFrom,
        value: (row) => formatDateTime(row.effectiveFrom),
      },
    ],
  );

  protected openSet(): void {
    const data: AccountMappingDialogData = { productId: this.productId() };
    this.dialogs
      .open<boolean, AccountMappingDialogData>(AccountMappingDialog, { data, disableClose: true })
      .closed.subscribe((saved) => {
        if (saved) {
          this.toast.success('catalog.accounts.saved');
          this.mappings.reload();
          this.changed.emit();
        }
      });
  }
}
