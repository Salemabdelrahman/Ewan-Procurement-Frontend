import { Component, DestroyRef, inject, input, model } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconButton } from '../button/icon-button/icon-button';
import { Icon } from '../icon/icon';

/** Search box that waits until the user stops typing. */
@Component({
  selector: 'app-search-input',
  imports: [Icon, IconButton, TranslocoPipe],
  templateUrl: './search-input.html',
  styleUrl: './search-input.scss',
})
export class SearchInput {
  readonly value = model('');
  readonly label = input('');
  readonly placeholder = input('');
  readonly delay = input(350);

  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected schedule(text: string): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.commit(text), this.delay());
  }

  protected commit(text: string): void {
    clearTimeout(this.timer);
    this.value.set(text.trim());
  }
}
