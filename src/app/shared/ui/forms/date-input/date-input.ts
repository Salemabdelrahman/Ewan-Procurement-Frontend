import { Component, ElementRef, input, model, viewChild } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { FieldControl } from '../field-control';
import { FormFieldLayout } from '../form-field/form-field';

/** Date without time, as an ISO string (`2026-01-31`) so it never shifts with the time zone. */
@Component({
  selector: 'app-date-input',
  imports: [FormFieldLayout],
  templateUrl: './date-input.html',
  styleUrl: './date-input.scss',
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
