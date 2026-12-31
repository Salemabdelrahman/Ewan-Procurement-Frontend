import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { saveBlob } from '@shared/ui/files/file.model';
import { FileUpload, UploadItem } from '@shared/ui/files/file-upload/file-upload';
import { firstValueFrom } from 'rxjs';
import { CatalogGateway } from '../../../application/catalog-gateway';
import { ImportResult, ImportRow, UnitOfMeasure } from '../../../domain/catalog.model';
import { FailureMessage, toFailureMessage } from '../../failure-message';
import { lastResult } from '../../last-result';

export interface ProductImportDialogData {
  readonly units: readonly UnitOfMeasure[];
}

type ImportColumn = 'row' | 'code' | 'name' | 'notes';

/** Adds many products from a CSV file: first a check, then the user confirms. */
@Component({
  selector: 'app-product-import-dialog',
  imports: [Alert, Button, DataTable, DataTableCell, DialogShell, FileUpload, TranslocoPipe],
  templateUrl: './product-import-dialog.html',
  styleUrl: '../../styles/form-dialog.scss',
})
export class ProductImportDialog {
  private readonly data = inject<ProductImportDialogData>(DIALOG_DATA);
  private readonly gateway = inject(CatalogGateway);
  /** Closes with the number of products that were added. */
  protected readonly ref = inject<DialogRef<number>>(DialogRef);

  protected readonly uploads = signal<readonly UploadItem[]>([]);
  protected readonly busy = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);
  protected readonly preview = signal<ImportResult | null>(null);
  private checked: File | null = null;

  /** Only the rows that need attention; a good file may have hundreds of others. */
  protected readonly notes = computed(() =>
    (this.preview()?.rows ?? []).filter((row) => row.errors.length || row.warnings.length),
  );
  protected readonly rowKey = (row: ImportRow): number => row.rowNumber;
  protected readonly columns = lastResult(
    (headers: Readonly<Record<ImportColumn, string>>): readonly ColumnDef<ImportRow>[] => [
      { key: 'row', header: headers.row, value: (row) => row.rowNumber, width: '4rem' },
      { key: 'code', header: headers.code, value: (row) => row.code },
      { key: 'name', header: headers.name, value: (row) => row.nameAr || row.nameEn, wrap: true },
      { key: 'notes', header: headers.notes, wrap: true },
    ],
  );

  protected onFiles(items: readonly UploadItem[]): void {
    this.uploads.set(items);
    const file = items.find((item) => item.status === 'ready')?.file ?? null;
    if (file !== this.checked) {
      this.checked = file;
      this.preview.set(null);
      this.failure.set(null);
      if (file) {
        void this.send(file, false);
      }
    }
  }

  protected async commit(): Promise<void> {
    if (this.checked) {
      await this.send(this.checked, true);
    }
  }

  protected downloadTemplate(): void {
    const unit = this.data.units[0]?.code ?? 'PCS';
    const lines = [
      'code,arabicName,englishName,type,unit,category,description',
      `PEN-01,قلم أزرق,Blue pen,StockItem,${unit},,`,
    ];
    // Excel reads Arabic correctly only when the file starts with this mark.
    saveBlob(new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv' }), 'products.csv');
  }

  private async send(file: File, commit: boolean): Promise<void> {
    this.busy.set(true);
    this.failure.set(null);
    try {
      const result = await firstValueFrom(this.gateway.importProducts(file, commit));
      if (commit) {
        this.ref.close(result.importedCount);
      } else if (file === this.checked) {
        this.preview.set(result);
      }
    } catch (error) {
      this.failure.set(toFailureMessage(mapHttpError(error)));
    } finally {
      this.busy.set(false);
    }
  }
}
