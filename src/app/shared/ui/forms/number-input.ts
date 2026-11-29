import { Component, ElementRef, input, linkedSignal, model, viewChild } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { toLatinDigits } from '@shared/utils/digits';
import { FieldControl } from './field-control';
import { FormFieldLayout } from './form-field';

/**
 * Number field that accepts Arabic digits and never uses the browser spinner,
 * which changes quantities by accident when the page is scrolled.
 */
@Component({
  selector: 'app-number-input',
  imports: [FormFieldLayout],
  template: `
    <app-form-field [control]="this">
      <span class="app-control-wrap">
        <input
          #input
          class="app-control u-numeric"
          [class.with-suffix]="suffix()"
          type="text"
          inputmode="decimal"
          autocomplete="off"
          [id]="inputId()"
          [name]="name()"
          [placeholder]="placeholder()"
          [value]="text()"
          [disabled]="disabled()"
          [readonly]="readonly()"
          [attr.aria-required]="required() || null"
          [attr.aria-invalid]="showErrors() || null"
          [attr.aria-describedby]="describedBy()"
          (input)="onInput(input)"
          (blur)="onBlur()"
        />
        @if (suffix()) {
          <span class="app-control-affix app-control-affix--end suffix">{{ suffix() }}</span>
        }
      </span>
    </app-form-field>
  `,
  styles: `
    :host {
      display: block;
    }

    .with-suffix {
      padding-inline-end: 4rem;
    }

    .suffix {
      padding-inline-end: var(--space-2);
      font-size: var(--text-xs);
    }
  `,
})
export class NumberInput extends FieldControl implements FormValueControl<number | null> {
  readonly value = model<number | null>(null);
  /** Digits after the decimal point. Use 0 for whole units. */
  readonly decimals = input(2);
  readonly suffix = input('');

  /** What the user sees while typing ("12." is not a number yet but must stay visible). */
  protected readonly text = linkedSignal<number | null, string>({
    source: this.value,
    computation: (value, previous) =>
      previous && parse(previous.value) === value ? previous.value : format(value),
  });
  private readonly element = viewChild.required<ElementRef<HTMLInputElement>>('input');

  focus(options?: FocusOptions): void {
    this.element().nativeElement.focus(options);
  }

  protected onInput(element: HTMLInputElement): void {
    const decimals = this.decimals();
    const pattern = decimals > 0 ? new RegExp(`^-?\\d*(?:\\.\\d{0,${decimals}})?`) : /^-?\d*/;
    const clean = pattern.exec(toLatinDigits(element.value).replace(/[^\d.-]/g, ''))?.[0] ?? '';
    if (element.value !== clean) {
      element.value = clean;
    }
    this.text.set(clean);
    this.value.set(parse(clean));
  }

  protected onBlur(): void {
    this.text.set(format(this.value()));
    this.touch.emit();
  }
}

function parse(text: string): number | null {
  const value = Number.parseFloat(text);
  return Number.isFinite(value) ? value : null;
}

function format(value: number | null): string {
  return value === null ? '' : String(value);
}
