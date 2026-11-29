import { Component, input, output, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { uniqueId } from '@shared/utils/uuid';
import { Button } from '../button/button';

/** Search and filters above a list. Project the search with `filterSearch`, the rest as content. */
@Component({
  selector: 'app-filter-bar',
  imports: [Button, TranslocoPipe],
  template: `
    <form [id]="formId" (submit)="onSubmit($event)" (reset)="onReset($event)">
      <div class="row">
        <div class="search"><ng-content select="[filterSearch]" /></div>
        <button
          appButton
          type="button"
          icon="filter"
          [attr.aria-expanded]="open()"
          [attr.aria-controls]="panelId"
          (click)="open.set(!open())"
        >
          {{ 'ui.filter.title' | transloco }}
          @if (activeCount() > 0) {
            <span class="count u-numeric">{{ activeCount() }}</span>
          }
        </button>
        <ng-content select="[filterActions]" />
      </div>
      <div class="panel" [id]="panelId" [hidden]="!open()">
        <div class="fields"><ng-content /></div>
        <div class="buttons">
          <button appButton type="submit" variant="primary" icon="search">
            {{ 'ui.filter.apply' | transloco }}
          </button>
          <button appButton type="reset">{{ 'ui.filter.reset' | transloco }}</button>
        </div>
      </div>
    </form>
  `,
  styles: `
    :host {
      display: block;
      padding: var(--space-4);
      border-block-end: 1px solid var(--color-divider);
    }

    .row,
    .buttons {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    .search {
      flex: 1;
      min-width: min(16rem, 100%);
    }

    .count {
      padding-inline: var(--space-2);
      border-radius: var(--radius-pill);
      background: var(--color-primary);
      color: var(--color-on-primary);
      font-size: var(--text-xs);
    }

    .panel {
      padding-block-start: var(--space-4);
    }

    .fields {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(14rem, 100%), 1fr));
      gap: var(--space-3) var(--space-4);
      margin-block-end: var(--space-4);
    }
  `,
})
export class FilterBar {
  readonly activeCount = input(0);
  readonly applied = output();
  readonly cleared = output();

  protected readonly open = signal(false);
  protected readonly formId = uniqueId('filter');
  protected readonly panelId = uniqueId('filter-panel');

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.applied.emit();
  }

  protected onReset(event: Event): void {
    // The page owns the values; the native reset would only change the DOM.
    event.preventDefault();
    this.cleared.emit();
  }
}
