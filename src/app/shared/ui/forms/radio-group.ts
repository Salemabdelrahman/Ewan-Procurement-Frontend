import { Component, input, model } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { FieldControl } from './field-control';
import { FormFieldLayout } from './form-field';
import { Option } from './option';

@Component({
  selector: 'app-radio-group',
  imports: [FormFieldLayout],
  template: `
    <app-form-field [control]="this">
      <div
        class="group"
        role="radiogroup"
        [id]="inputId()"
        [attr.aria-labelledby]="label() ? inputId() + '-label' : null"
        [attr.aria-describedby]="describedBy()"
        [attr.aria-required]="required() || null"
        [attr.aria-invalid]="showErrors() || null"
      >
        @for (option of options(); track option.value) {
          <label class="option">
            <input
              type="radio"
              [name]="inputId()"
              [checked]="option.value === value()"
              [disabled]="disabled() || option.disabled"
              (change)="value.set(option.value)"
              (blur)="touch.emit()"
            />
            {{ option.label }}
          </label>
        }
      </div>
    </app-form-field>
  `,
  styles: `
    :host {
      display: block;
    }

    .group {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2) var(--space-5);
    }

    .option {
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
    }
  `,
})
export class RadioGroup<T> extends FieldControl implements FormValueControl<T | null> {
  readonly value = model<T | null>(null);
  readonly options = input.required<readonly Option<T>[]>();
}
