import { Component, computed, input, model } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { uniqueId } from '@shared/utils/uuid';
import { IconButton } from '../button/icon-button/icon-button';

/** Server-side paging. `page` is 1-based. */
@Component({
  selector: 'app-paginator',
  imports: [IconButton, TranslocoPipe],
  templateUrl: './paginator.html',
  styleUrl: './paginator.scss',
})
export class Paginator {
  readonly page = model(1);
  readonly pageSize = model(20);
  readonly total = input.required<number>();
  readonly sizes = input<readonly number[]>([10, 20, 50, 100]);

  protected readonly sizeId = uniqueId('page-size');
  protected readonly pages = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));
  protected readonly from = computed(() =>
    this.total() === 0 ? 0 : (this.page() - 1) * this.pageSize() + 1,
  );
  protected readonly to = computed(() => Math.min(this.page() * this.pageSize(), this.total()));

  protected changeSize(size: number): void {
    this.pageSize.set(size);
    this.page.set(1);
  }
}
