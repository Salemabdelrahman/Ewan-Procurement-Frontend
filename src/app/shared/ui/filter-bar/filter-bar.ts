import { Component, input, output, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { uniqueId } from '@shared/utils/uuid';
import { Button } from '../button/button';

/** Search and filters above a list. Project the search with `filterSearch`, the rest as content. */
@Component({
  selector: 'app-filter-bar',
  imports: [Button, TranslocoPipe],
  templateUrl: './filter-bar.html',
  styleUrl: './filter-bar.scss',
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
