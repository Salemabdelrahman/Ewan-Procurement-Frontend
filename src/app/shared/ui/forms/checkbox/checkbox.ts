import { booleanAttribute, Component, ElementRef, input, model, viewChild } from '@angular/core';
import type { FormCheckboxControl } from '@angular/forms/signals';
import { FieldControl } from '../field-control';

@Component({
  selector: 'app-checkbox',
  templateUrl: './checkbox.html',
  styleUrl: './checkbox.scss',
})
export class Checkbox extends FieldControl implements FormCheckboxControl {
  readonly checked = model(false);
  readonly indeterminate = input(false, { transform: booleanAttribute });
  /** For a checkbox without visible text, such as a table row selector. */
  readonly ariaLabel = input('');

  private readonly element = viewChild.required<ElementRef<HTMLInputElement>>('input');

  focus(options?: FocusOptions): void {
    this.element().nativeElement.focus(options);
  }
}
