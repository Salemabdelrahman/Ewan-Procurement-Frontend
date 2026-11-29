import { booleanAttribute, Component, ElementRef, input, model, viewChild } from '@angular/core';
import type { FormCheckboxControl } from '@angular/forms/signals';
import { FieldControl } from './field-control';

@Component({
  selector: 'app-checkbox',
  template: `
    <label class="row">
      <input
        #input
        type="checkbox"
        [id]="inputId()"
        [name]="name()"
        [checked]="checked()"
        [indeterminate]="indeterminate()"
        [disabled]="disabled()"
        [attr.aria-label]="ariaLabel() || null"
        [attr.aria-invalid]="showErrors() || null"
        (change)="checked.set(input.checked)"
        (blur)="touch.emit()"
      />
      @if (label()) {
        <span>{{ label() }}</span>
      }
    </label>
  `,
  styles: `
    :host {
      display: inline-block;
    }

    .row {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      cursor: pointer;
    }

    input {
      width: 1.125rem;
      height: 1.125rem;
      margin: 0;
      accent-color: var(--color-primary);
      cursor: inherit;
    }

    .row:has(:disabled) {
      color: var(--color-text-muted);
      cursor: not-allowed;
    }
  `,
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
