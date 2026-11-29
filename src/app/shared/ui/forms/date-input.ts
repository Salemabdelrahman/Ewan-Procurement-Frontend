import { Component, ElementRef, input, model, viewChild } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { FieldControl } from './field-control';
import { FormFieldLayout } from './form-field';

/** Date without time, as an ISO string (`2026-01-31`) so it never shifts with the time zone. */
@Component({
  selector: 'app-date-input',
  imports: [FormFieldLayout],
  template: `
    <app-form-field [control]="this">
      <input
        #input
        class="app-control u-numeric"
        type="date"
        [id]="inputId()"
        [name]="name()"
        [attr.min]="earliest() || null"
        [attr.max]="latest() || null"
        [value]="value()"
        [disabled]="disabled()"
        [readonly]="readonly()"
        [attr.aria-required]="required() || null"
        [attr.aria-invalid]="showErrors() || null"
        [attr.aria-describedby]="describedBy()"
        (input)="value.set(input.value)"
        (blur)="touch.emit()"
      />
    </app-form-field>
  `,
  styles: `
    :host {
      display: block;
    }
  `,
})
export class DateInput extends FieldControl implements FormValueControl<string> {
  readonly value = model('');
  readonly earliest = input('');
  readonly latest = input('');

  private readonly element = viewChild.required<ElementRef<HTMLInputElement>>('input');

  focus(options?: FocusOptions): void {
    this.element().nativeElement.focus(options);
  }
}
