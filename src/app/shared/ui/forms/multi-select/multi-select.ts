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
import { normalizeText } from '@shared/utils/normalize-text';
import { Icon } from '../../icon/icon';
import { Spinner } from '../../spinner/spinner';
import { FieldControl } from '../field-control';
import { FormFieldLayout } from '../form-field/form-field';
import { Option } from '../option';

const POSITIONS: ConnectedPosition[] = [
  { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
  { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
];
/** Chips shown in the field before "+n". */
const VISIBLE_CHIPS = 3;

/** Several choices from a searchable list, with "select all" for the visible options. */
@Component({
  selector: 'app-multi-select',
  imports: [CdkConnectedOverlay, CdkOverlayOrigin, FormFieldLayout, Icon, Spinner, TranslocoPipe],
  templateUrl: './multi-select.html',
  styleUrl: './multi-select.scss',
})
export class MultiSelect<T> extends FieldControl implements FormValueControl<readonly T[]> {
  readonly value = model<readonly T[]>([]);
  readonly options = input.required<readonly Option<T>[]>();
  readonly loading = input(false, { transform: booleanAttribute });
  readonly clearable = input(true, { transform: booleanAttribute });

  protected readonly positions = POSITIONS;
  protected readonly open = signal(false);
  protected readonly query = signal('');
  protected readonly panelWidth = signal(0);

  protected readonly selectedSet = computed(() => new Set(this.value()));
  protected readonly selectedOptions = computed(() =>
    this.options().filter((option) => this.selectedSet().has(option.value)),
  );
  protected readonly chips = computed(() => this.selectedOptions().slice(0, VISIBLE_CHIPS));
  protected readonly hiddenCount = computed(() =>
    Math.max(0, this.selectedOptions().length - VISIBLE_CHIPS),
  );
  protected readonly filtered = computed(() => {
    const query = normalizeText(this.query());
    return query
      ? this.options().filter((option) =>
          normalizeText(`${option.label} ${option.description ?? ''}`).includes(query),
        )
      : this.options();
  });
  private readonly selectable = computed(() =>
    this.filtered().filter((option) => !option.disabled),
  );
  protected readonly allSelected = computed(
    () =>
      this.selectable().length > 0 &&
      this.selectable().every((option) => this.selectedSet().has(option.value)),
  );
  protected readonly someSelected = computed(
    () =>
      !this.allSelected() &&
      this.selectable().some((option) => this.selectedSet().has(option.value)),
  );
  protected readonly activeIndex = linkedSignal<number>(() => (this.filtered().length ? 0 : -1));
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

  protected onAttached(): void {
    afterNextRender(() => this.searchBox()?.nativeElement.focus(), { injector: this.injector });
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

  protected toggle(option: Option<T>): void {
    if (option.disabled) {
      return;
    }
    const next = new Set(this.value());
    if (!next.delete(option.value)) {
      next.add(option.value);
    }
    this.value.set(
      this.options()
        .filter((item) => next.has(item.value))
        .map((item) => item.value),
    );
  }

  /** Selects or clears the options that match the search, keeping the others as they are. */
  protected toggleAll(): void {
    const next = new Set(this.value());
    const select = !this.allSelected();
    for (const option of this.selectable()) {
      if (select) {
        next.add(option.value);
      } else {
        next.delete(option.value);
      }
    }
    this.value.set(
      this.options()
        .filter((item) => next.has(item.value))
        .map((item) => item.value),
    );
  }

  protected clear(): void {
    this.value.set([]);
    this.focus();
  }

  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.show();
    }
  }

  protected onPanelKeydown(event: KeyboardEvent): void {
    const options = this.filtered();
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        if (options.length) {
          const step = event.key === 'ArrowDown' ? 1 : -1;
          this.activeIndex.set((this.activeIndex() + step + options.length) % options.length);
          this.scrollToActive();
        }
        break;
      }
      case 'Enter': {
        event.preventDefault();
        const option = options[this.activeIndex()];
        if (option) {
          this.toggle(option);
        }
        break;
      }
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        this.hide();
        break;
      case 'Tab':
        this.hide(false);
        break;
    }
  }

  private scrollToActive(): void {
    const id = this.activeId();
    const element = id ? this.list()?.nativeElement.querySelector(`#${id}`) : null;
    element?.scrollIntoView?.({ block: 'nearest' });
  }
}
