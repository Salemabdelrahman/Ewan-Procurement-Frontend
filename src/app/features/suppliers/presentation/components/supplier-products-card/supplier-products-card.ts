import { Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { lastResult } from '@shared/utils/last-result';
import { Alert } from '@shared/ui/alert/alert';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { IconButton } from '@shared/ui/button/icon-button/icon-button';
import { Card } from '@shared/ui/card/card';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { ToastService } from '@shared/ui/toast/toast-service';
import { SupplierGateway } from '../../../application/supplier-gateway';
import { Qualification, QUALIFICATION_STATUS_KEYS, Supplier } from '../../../domain/supplier.model';
import { QUALIFICATION_TONES } from '../../status-tones';
import { SupplierAccess } from '../../supplier-access';
import { SupplierActions } from '../../supplier-actions';
import {
  QualificationDialog,
  QualificationDialogData,
} from '../qualification-dialog/qualification-dialog';

type ProductColumn = 'product' | 'supplierSku' | 'leadTimeDays' | 'status' | 'actions';

@Component({
  selector: 'app-supplier-products-card',
  imports: [Alert, Badge, Button, Card, DataTable, DataTableCell, IconButton, TranslocoPipe],
  templateUrl: './supplier-products-card.html',
})
export class SupplierProductsCard {
  readonly supplier = input.required<Supplier>();

  private readonly gateway = inject(SupplierGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);
  private readonly actions = inject(SupplierActions);
  private readonly language = inject(TranslocoService).activeLang;
  protected readonly access = inject(SupplierAccess);

  protected readonly items = rxResource({
    params: () => this.supplier().id,
    stream: ({ params }) => this.gateway.qualifications({ status: null, supplierId: params }),
  });
  protected readonly rows = computed(() => (this.items.hasValue() ? this.items.value() : []));
  protected readonly statusKeys = QUALIFICATION_STATUS_KEYS;
  protected readonly tones = QUALIFICATION_TONES;
  protected readonly rowKey = (row: Qualification): string => row.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<ProductColumn, string>>): readonly ColumnDef<Qualification>[] => [
      { key: 'product', header: headers.product, wrap: true },
      { key: 'supplierSku', header: headers.supplierSku, value: (row) => row.supplierSku },
      {
        key: 'leadTimeDays',
        header: headers.leadTimeDays,
        value: (row) => String(row.leadTimeDays),
        align: 'end',
      },
      { key: 'status', header: headers.status },
      { key: 'actions', header: headers.actions, align: 'end' },
    ],
  );

  protected productName(item: Qualification): string {
    return this.language() === 'en' && item.productNameEn ? item.productNameEn : item.productNameAr;
  }

  protected openAdd(): void {
    const supplier = this.supplier();
    const data: QualificationDialogData = {
      supplierId: supplier.id,
      defaultLeadTimeDays: supplier.terms.defaultLeadTimeDays,
    };
    this.dialogs
      .open<boolean, QualificationDialogData>(QualificationDialog, { data, disableClose: true })
      .closed.subscribe((saved) => {
        if (saved) {
          this.toast.success('suppliers.products.requested');
          this.items.reload();
        }
      });
  }

  protected async review(item: Qualification, approve: boolean): Promise<void> {
    if (await this.actions.reviewQualification(item, approve)) {
      this.items.reload();
    }
  }
}
