import { Component, DestroyRef, inject, input, model } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconButton } from '../button/icon-button';
import { Icon } from '../icon/icon';

/** Search box that waits until the user stops typing. */
@Component({
  selector: 'app-search-input',
  imports: [Icon, IconButton, TranslocoPipe],
  template: `
    <span class="app-control-wrap">
      <span class="app-control-affix app-control-affix--start"><app-icon name="search" /></span>
      <input
        #input
        class="app-control input"
        type="search"
        autocomplete="off"
        [attr.aria-label]="label() || ('common.search' | transloco)"
        [placeholder]="placeholder() || ('common.search' | transloco)"
        [value]="value()"
        (input)="schedule(input.value)"
        (keydown.enter)="commit(input.value)"
      />
      @if (value()) {
        <span class="app-control-affix app-control-affix--end">
          <button
            appIconButton
            icon="close"
            [iconSize]="14"
            [label]="'common.clear' | transloco"
            (click)="commit(''); input.focus()"
          ></button>
        </span>
      }
    </span>
  `,
  styles: `
    :host {
      display: block;
      min-width: min(18rem, 100%);
    }

    .input {
      padding-inline: 2.5rem;
    }

    .input::-webkit-search-cancel-button {
      display: none;
    }
  `,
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
