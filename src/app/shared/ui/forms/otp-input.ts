import { Component, computed, ElementRef, input, model, output, viewChildren } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { toLatinDigits } from '@shared/utils/digits';
import { FieldControl } from './field-control';
import { FormFieldLayout } from './form-field';

/** One box per digit. Supports paste, SMS autofill, Backspace and arrow keys. */
@Component({
  selector: 'app-otp-input',
  imports: [FormFieldLayout, TranslocoPipe],
  template: `
    <app-form-field [control]="this">
      <div
        class="boxes"
        dir="ltr"
        role="group"
        [attr.aria-label]="label()"
        [attr.aria-describedby]="describedBy()"
      >
        @for (digit of digits(); track $index) {
          <input
            #box
            class="app-control box"
            type="text"
            inputmode="numeric"
            [id]="$first ? inputId() : inputId() + '-' + $index"
            [attr.autocomplete]="$first ? 'one-time-code' : 'off'"
            [value]="digit"
            [disabled]="disabled()"
            [attr.aria-label]="'ui.otp.digit' | transloco: { index: $index + 1, count: length() }"
            [attr.aria-invalid]="showErrors() || null"
            (input)="onInput($index, box)"
            (keydown)="onKeydown($index, $event)"
            (focus)="box.select()"
            (blur)="touch.emit()"
          />
        }
      </div>
    </app-form-field>
  `,
  styles: `
    :host {
      display: block;
    }

    .boxes {
      display: flex;
      justify-content: center;
      gap: var(--space-3);
    }

    .box {
      width: 3.25rem;
      height: 3.5rem;
      padding: 0;
      font-size: var(--text-xl);
      font-weight: 700;
      text-align: center;
    }
  `,
})
export class OtpInput extends FieldControl implements FormValueControl<string> {
  readonly value = model('');
  readonly length = input(4);
  /** Emits when the last digit is entered. */
  readonly completed = output<string>();

  protected readonly digits = computed(() =>
    Array.from({ length: this.length() }, (_, index) => this.value()[index]?.trim() ?? ''),
  );
  private readonly boxes = viewChildren<ElementRef<HTMLInputElement>>('box');

  focus(options?: FocusOptions): void {
    this.boxes()[0]?.nativeElement.focus(options);
  }

  protected onInput(index: number, box: HTMLInputElement): void {
    const typed = toLatinDigits(box.value).replace(/\D/g, '');
    const next = [...this.digits()];
    if (!typed) {
      next[index] = '';
    }
    // More than one character means paste or SMS autofill: spread it over the boxes.
    [...typed].slice(0, next.length - index).forEach((digit, offset) => {
      next[index + offset] = digit;
    });
    box.value = next[index];
    this.commit(next);
    if (typed) {
      this.focusBox(Math.min(index + typed.length, next.length - 1));
    }
  }

  protected onKeydown(index: number, event: KeyboardEvent): void {
    if (event.key === 'Backspace' && !this.digits()[index] && index > 0) {
      event.preventDefault();
      const next = [...this.digits()];
      next[index - 1] = '';
      this.commit(next);
      this.focusBox(index - 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.focusBox(index - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.focusBox(index + 1);
    }
  }

  private commit(digits: readonly string[]): void {
    // A space keeps the position of an empty box in the middle.
    const value = digits
      .map((digit) => digit || ' ')
      .join('')
      .trimEnd();
    this.value.set(value);
    if (digits.every(Boolean)) {
      this.completed.emit(value);
    }
  }

  private focusBox(index: number): void {
    this.boxes()[index]?.nativeElement.focus();
  }
}
