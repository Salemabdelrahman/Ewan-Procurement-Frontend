import { Directive, inject, input, TemplateRef } from '@angular/core';

export interface CellContext<T> {
  readonly $implicit: T;
}

/** Custom cell: `<ng-template appCell="status" [appCellOf]="rows()" let-row>…</ng-template>`. */
@Directive({ selector: 'ng-template[appCell]' })
export class DataTableCell<T> {
  readonly appCell = input.required<string>();
  /** Only used to give `let-row` its type. */
  readonly appCellOf = input<readonly T[]>();
  readonly template = inject<TemplateRef<CellContext<T>>>(TemplateRef);

  static ngTemplateContextGuard<T>(
    _directive: DataTableCell<T>,
    _context: unknown,
  ): _context is CellContext<T> {
    return true;
  }
}
