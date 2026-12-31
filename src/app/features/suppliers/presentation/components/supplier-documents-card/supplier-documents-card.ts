import { Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { formatDate } from '@shared/utils/format-date';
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
import { SupplierDocument } from '../../../domain/supplier.model';
import { SupplierFiles } from '../../supplier-files';
import { DocumentDialog, DocumentDialogData } from '../document-dialog/document-dialog';

type DocumentColumn = 'type' | 'number' | 'expiresAt' | 'state' | 'actions';

@Component({
  selector: 'app-supplier-documents-card',
  imports: [Alert, Badge, Button, Card, DataTable, DataTableCell, IconButton, TranslocoPipe],
  templateUrl: './supplier-documents-card.html',
})
export class SupplierDocumentsCard {
  readonly supplierId = input.required<string>();

  private readonly gateway = inject(SupplierGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);
  protected readonly files = inject(SupplierFiles);

  protected readonly compliance = rxResource({
    params: () => this.supplierId(),
    stream: ({ params }) => this.gateway.compliance(params),
  });
  protected readonly rows = computed(() =>
    this.compliance.hasValue() ? this.compliance.value().documents : [],
  );
  protected readonly missing = computed(() =>
    this.compliance.hasValue() ? this.compliance.value().missingDocumentTypes : [],
  );
  protected readonly rowKey = (row: SupplierDocument): string => row.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<DocumentColumn, string>>): readonly ColumnDef<SupplierDocument>[] => [
      { key: 'type', header: headers.type },
      { key: 'number', header: headers.number, value: (row) => row.number },
      {
        key: 'expiresAt',
        header: headers.expiresAt,
        value: (row) => formatDate(row.expiresAt),
      },
      { key: 'state', header: headers.state },
      { key: 'actions', header: headers.actions, align: 'end' },
    ],
  );

  protected typeKey(type: string): string {
    return `suppliers.documents.types.${type}`;
  }

  protected isKnown(type: string): boolean {
    return /^(CR|VAT|ZAKAT|GOSI|MUNICIPALITY|BANK_LETTER)$/.test(type);
  }

  protected openAdd(type?: string): void {
    const data: DocumentDialogData = { supplierId: this.supplierId(), type: type ?? null };
    this.dialogs
      .open<boolean, DocumentDialogData>(DocumentDialog, { data, disableClose: true })
      .closed.subscribe((saved) => {
        if (saved) {
          this.toast.success('suppliers.documents.saved');
          this.compliance.reload();
        }
      });
  }
}
