import { CdkConnectedOverlay, CdkOverlayOrigin, ConnectedPosition } from '@angular/cdk/overlay';
import {
  afterNextRender,
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  model,
  signal,
  viewChild,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { Icon } from '../icon/icon';
import { Spinner } from '../spinner/spinner';
import { FieldControl } from './field-control';
import { FormFieldLayout } from './form-field';
import { Option } from './option';

const SEARCH_THRESHOLD = 8;
const POSITIONS: ConnectedPosition[] = [
  { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
  { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
];

/** Single-choice list. A search box appears by itself when there are many options. */
@Component({
  selector: 'app-select',
  imports: [CdkConnectedOverlay, CdkOverlayOrigin, FormFieldLayout, Icon, Spinner, TranslocoPipe],
  templateUrl: './select.html',
  styleUrl: './select.scss',
})
export class Select<T> extends FieldControl implements FormValueControl<T | null> {
  readonly value = model<T | null>(null);
  readonly options = input.required<readonly Option<T>[]>();
  readonly loading = input(false, { transform: booleanAttribute });
  readonly clearable = input(false, { transform: booleanAttribute });
  readonly searchable = input<boolean | 'auto'>('auto');

  protected readonly positions = POSITIONS;
  protected readonly open = signal(false);
  protected readonly query = signal('');
  protected readonly panelWidth = signal(0);

  protected readonly selected = computed(() =>
    this.options().find((option) => option.value === this.value()),
  );
  protected readonly hasSearch = computed(() =>
    this.searchable() === 'auto' ? this.options().length > SEARCH_THRESHOLD : this.searchable(),
  );
  protected readonly filtered = computed(() => {
    const query = normalize(this.query());
    return query
      ? this.options().filter((option) =>
          normalize(`${option.label} ${option.description ?? ''}`).includes(query),
        )
      : this.options();
  });
  protected readonly activeIndex = linkedSignal(() => {
    const options = this.filtered();
    const current = options.findIndex((option) => option.value === this.value());
    return current >= 0 ? current : options.findIndex((option) => !option.disabled);
  });
  protected readonly activeId = computed(() =>
    this.activeIndex() >= 0 ? this.optionId(this.activeIndex()) : null,
  );

  private readonly injector = inject(Injector);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly searchBox = viewChild<ElementRef<HTMLInputElement>>('search');
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');

  focus(options?: FocusOptions): void {
    this.trigger().nativeElement.focus(options);
  }

  protected optionId(index: number): string {
    return `${this.inputId()}-option-${index}`;
  }

  protected show(): void {
    if (this.disabled() || this.readonly() || this.open()) {
      return;
    }
    this.query.set('');
    this.panelWidth.set(this.trigger().nativeElement.offsetWidth);
    this.open.set(true);
  }

  /** Called when the overlay is in the DOM. */
  protected onAttached(): void {
    afterNextRender(
      () => {
        (this.searchBox() ?? this.list())?.nativeElement.focus();
        this.scrollToActive();
      },
      { injector: this.injector },
    );
  }

  protected hide(restoreFocus = true): void {
    if (!this.open()) {
      return;
    }
    this.open.set(false);
    this.touch.emit();
    if (restoreFocus) {
      this.focus();
    }
  }

  protected choose(option: Option<T>): void {
    if (!option.disabled) {
      this.value.set(option.value);
      this.hide();
    }
  }

  protected clear(): void {
    this.value.set(null);
    this.focus();
  }

  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.show();
    } else if (event.key === 'Delete' && this.clearable()) {
      this.value.set(null);
    }
  }

  protected onPanelKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowDown':
        this.move(event, 1);
        break;
      case 'ArrowUp':
        this.move(event, -1);
        break;
      case 'Enter': {
        event.preventDefault();
        const option = this.filtered()[this.activeIndex()];
        if (option) {
          this.choose(option);
        }
        break;
      }
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        this.hide();
        break;
      case 'Tab':
        this.hide();
        break;
    }
  }

  private move(event: KeyboardEvent, step: 1 | -1): void {
    event.preventDefault();
    const options = this.filtered();
    for (let count = 1; count <= options.length; count += 1) {
      const index = (this.activeIndex() + step * count + options.length * 2) % options.length;
      if (!options[index].disabled) {
        this.activeIndex.set(index);
        this.scrollToActive();
        return;
      }
    }
  }

  private scrollToActive(): void {
    const id = this.activeId();
    const element = id ? this.list()?.nativeElement.querySelector(`#${id}`) : null;
    element?.scrollIntoView?.({ block: 'nearest' });
  }
}

/** Ignores case, Arabic diacritics and the common letter variants, so search finds both spellings. */
function normalize(text: string): string {
  return text
    .toLocaleLowerCase()
    .normalize('NFD')
    .replace(/[̀-ًͯ-ٰٟـ]/g, '')
    .replace(/[آأإ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim();
}
