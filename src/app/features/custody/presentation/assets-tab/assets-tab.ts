import { Can } from '@core/auth/can-directive';
import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '@shared/ui/button/button';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { ToastService } from '@shared/ui/toast/toast-service';
import { formatDate } from '@shared/utils/format-date';
import { lastResult } from '@shared/utils/last-result';
import { CustodyGateway } from '../../application/custody-gateway';
import { asUtc, Asset, AssetCandidate, money } from '../../domain/custody.model';
import { AssetDialog } from '../asset-dialog/asset-dialog';
import { TransferDialog } from '../transfer-dialog/transfer-dialog';

type CandidateColumn = 'product' | 'receipt' | 'serials' | 'actions';
type AssetColumn = 'product' | 'custodian' | 'cost' | 'date' | 'actions';

@Component({
  selector: 'app-assets-tab',
  imports: [Can, Button, DataTable, DataTableCell, TranslocoPipe],
  templateUrl: './assets-tab.html',
  styleUrl: '../styles/tab.scss',
})
export class AssetsTab {
  private readonly gateway = inject(CustodyGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);

  protected readonly data = rxResource({ stream: () => this.gateway.operations() });
  protected readonly candidates = computed(() =>
    this.data.hasValue() ? this.data.value().candidates : [],
  );
  protected readonly assets = computed(() =>
    this.data.hasValue() ? this.data.value().assets : [],
  );
  protected readonly candidateKey = (row: AssetCandidate): string => row.goodsReceiptLineId;
  protected readonly assetKey = (row: Asset): string => row.id;

  protected readonly candidateColumns = lastResult(
    (headers: Readonly<Record<CandidateColumn, string>>): readonly ColumnDef<AssetCandidate>[] => [
      { key: 'product', header: headers.product, wrap: true, value: (row) => row.productName },
      { key: 'receipt', header: headers.receipt, wrap: true },
      {
        key: 'serials',
        header: headers.serials,
        wrap: true,
        value: (row) => row.serialNumbers.join('، '),
      },
      { key: 'actions', header: headers.actions, align: 'end', width: '12rem' },
    ],
  );

  protected readonly assetColumns = lastResult(
    (headers: Readonly<Record<AssetColumn, string>>): readonly ColumnDef<Asset>[] => [
      { key: 'product', header: headers.product, wrap: true },
      { key: 'custodian', header: headers.custodian, value: (row) => row.custodianName },
      {
        key: 'cost',
        header: headers.cost,
        value: (row) => money(row.acquisitionCost, ''),
      },
      {
        key: 'date',
        header: headers.date,
        value: (row) => formatDate(asUtc(row.acquiredAtUtc)),
      },
      { key: 'actions', header: headers.actions, align: 'end', width: '12rem' },
    ],
  );

  protected register(candidate: AssetCandidate): void {
    this.dialogs
      .open<boolean>(AssetDialog, { data: { candidate }, size: 'sm', disableClose: true })
      .closed.subscribe((saved) => this.saved(saved, 'custody.toast.registered'));
  }

  protected transfer(asset: Asset): void {
    this.dialogs
      .open<boolean>(TransferDialog, { data: { asset }, size: 'sm', disableClose: true })
      .closed.subscribe((saved) => this.saved(saved, 'custody.toast.transferred'));
  }

  private saved(saved: boolean | undefined, message: string): void {
    if (saved) {
      this.toast.success(message);
      this.data.reload();
    }
  }
}
