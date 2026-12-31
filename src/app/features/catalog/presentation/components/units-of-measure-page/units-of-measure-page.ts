import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '@shared/ui/button/button';
import { DataTable } from '@shared/ui/data-table/data-table';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { ToastService } from '@shared/ui/toast/toast-service';
import { CatalogGateway } from '../../../application/catalog-gateway';
import { UnitOfMeasure } from '../../../domain/catalog.model';
import { CatalogAccess } from '../../catalog-access';
import { lastResult } from '../../last-result';
import { UnitOfMeasureDialog } from '../unit-of-measure-dialog/unit-of-measure-dialog';

type UnitColumn = 'code' | 'nameAr' | 'nameEn' | 'decimalPlaces';

@Component({
  selector: 'app-units-of-measure-page',
  imports: [Button, DataTable, PageHeader, TranslocoPipe],
  templateUrl: './units-of-measure-page.html',
  styles: ':host { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-5); }',
})
export class UnitsOfMeasurePage {
  private readonly gateway = inject(CatalogGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);
  protected readonly canManage = inject(CatalogAccess).canManage;

  protected readonly units = rxResource({ stream: () => this.gateway.units() });
  protected readonly rows = computed(() => (this.units.hasValue() ? this.units.value() : []));
  protected readonly rowKey = (unit: UnitOfMeasure): string => unit.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<UnitColumn, string>>): readonly ColumnDef<UnitOfMeasure>[] => [
      { key: 'code', header: headers.code, value: (row) => row.code, width: '9rem' },
      { key: 'nameAr', header: headers.nameAr, value: (row) => row.nameAr },
      { key: 'nameEn', header: headers.nameEn, value: (row) => row.nameEn },
      {
        key: 'decimalPlaces',
        header: headers.decimalPlaces,
        value: (row) => row.decimalPlaces,
        align: 'center',
        width: '9rem',
      },
    ],
  );

  protected open(): void {
    this.dialogs
      .open<boolean>(UnitOfMeasureDialog, { disableClose: true })
      .closed.subscribe((saved) => {
        if (saved) {
          this.toast.success('catalog.units.created');
          this.units.reload();
        }
      });
  }
}
