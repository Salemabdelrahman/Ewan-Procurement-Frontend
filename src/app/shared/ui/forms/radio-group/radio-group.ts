import { Component, input, model } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { FieldControl } from '../field-control';
import { FormFieldLayout } from '../form-field/form-field';
import { Option } from '../option';

@Component({
  selector: 'app-radio-group',
  imports: [FormFieldLayout],
  templateUrl: './radio-group.html',
  styleUrl: './radio-group.scss',
})
export class RadioGroup<T> extends FieldControl implements FormValueControl<T | null> {
  readonly value = model<T | null>(null);
  readonly options = input.required<readonly Option<T>[]>();
}
