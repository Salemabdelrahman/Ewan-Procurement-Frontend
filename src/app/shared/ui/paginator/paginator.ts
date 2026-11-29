import { Component, computed, input, model } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { uniqueId } from '@shared/utils/uuid';
import { IconButton } from '../button/icon-button';

/** Server-side paging. `page` is 1-based. */
@Component({
  selector: 'app-paginator',
  imports: [IconButton, TranslocoPipe],
  template: `
    <nav [attr.aria-label]="'ui.paginator.label' | transloco">
      <label class="size" [for]="sizeId">
        {{ 'ui.paginator.pageSize' | transloco }}
        <select #size class="app-control" [id]="sizeId" (change)="changeSize(+size.value)">
          @for (option of sizes(); track option) {
            <option [value]="option" [selected]="option === pageSize()">{{ option }}</option>
          }
        </select>
      </label>
      <p class="u-numeric" aria-live="polite">
        {{ 'ui.paginator.range' | transloco: { from: from(), to: to(), total: total() } }}
      </p>
      <div class="buttons">
        <button
          appIconButton
          icon="chevron-left"
          flipRtl
          [label]="'ui.paginator.previous' | transloco"
          [disabled]="page() <= 1"
          (click)="page.set(page() - 1)"
        ></button>
        <span class="u-numeric">
          {{ 'ui.paginator.page' | transloco: { page: page(), pages: pages() } }}
        </span>
        <button
          appIconButton
          icon="chevron-right"
          flipRtl
          [label]="'ui.paginator.next' | transloco"
          [disabled]="page() >= pages()"
          (click)="page.set(page() + 1)"
        ></button>
      </div>
    </nav>
  `,
  styles: `
    nav {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-2) var(--space-5);
      padding: var(--space-2) var(--space-4);
      color: var(--color-text-muted);
      font-size: var(--text-sm);
    }

    .size,
    .buttons {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }

    select {
      width: auto;
      min-height: var(--control-height-sm);
      padding-block: 0;
    }
  `,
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
