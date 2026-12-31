import { booleanAttribute, Component, computed, inject, input, output } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { ToastService } from '@shared/ui/toast/toast-service';
import { localName, Product, UnitConversion, UnitOfMeasure } from '../../../domain/catalog.model';
import { CatalogAccess } from '../../catalog-access';
import { lastResult } from '../../last-result';
import {
  UnitConversionDialog,
  UnitConversionDialogData,
} from '../unit-conversion-dialog/unit-conversion-dialog';

/** Other units of a product and how many base units each one holds. */
@Component({
  selector: 'app-product-units-card',
  imports: [Button, Card, DataTable, DataTableCell, TranslocoPipe],
  templateUrl: './product-units-card.html',
})
export class ProductUnitsCard {
  readonly product = input.required<Product>();
  readonly units = input.required<readonly UnitOfMeasure[]>();
  readonly conversions = input.required<readonly UnitConversion[]>();
  readonly loading = input(false, { transform: booleanAttribute });
  readonly failed = input(false, { transform: booleanAttribute });
  /** The list must be read again. */
  readonly changed = output();

  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);
  protected readonly canManage = inject(CatalogAccess).canManage;
  private readonly language = inject(TranslocoService).activeLang;

  /** Units not used by this product yet. */
  protected readonly available = computed(() => {
    const used = new Set([
      this.product().baseUomId,
      ...this.conversions().map((item) => item.unitId),
    ]);
    return this.units().filter((unit) => !used.has(unit.id));
  });
  protected readonly baseUnit = computed(() => this.unitName(this.product().baseUomId));
  protected readonly rowKey = (row: UnitConversion): string => row.unitId;

  protected readonly columns = lastResult(
    (
      headers: Readonly<Record<'code' | 'unit' | 'equals', string>>,
    ): readonly ColumnDef<UnitConversion>[] => [
      { key: 'code', header: headers.code, value: (row) => row.code, width: '9rem' },
      { key: 'unit', header: headers.unit, value: (row) => this.unitName(row.unitId) },
      { key: 'equals', header: headers.equals },
    ],
  );

  protected openAdd(): void {
    const data: UnitConversionDialogData = {
      productId: this.product().id,
      baseUnit: this.baseUnit(),
      units: this.available(),
    };
    this.dialogs
      .open<boolean, UnitConversionDialogData>(UnitConversionDialog, { data, disableClose: true })
      .closed.subscribe((saved) => {
        if (saved) {
          this.toast.success('catalog.conversions.created');
          this.changed.emit();
        }
      });
  }

  private unitName(unitId: string): string {
    const unit = this.units().find((item) => item.id === unitId);
    return unit ? localName(unit, this.language()) : '—';
  }
}
