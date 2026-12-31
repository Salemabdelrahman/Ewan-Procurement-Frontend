import { Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Icon } from '../../icon/icon';
import { FieldControl } from '../field-control';

/** Label, hint and error around one control. */
@Component({
  selector: 'app-form-field',
  imports: [Icon, TranslocoPipe],
  templateUrl: './form-field.html',
  styleUrl: './form-field.scss',
})
export class FormFieldLayout {
  readonly control = input.required<FieldControl>();

  /** First error. A message coming from the server wins over the translated validation text. */
  protected readonly error = computed(() => {
    const [first] = this.control().errors();
    return {
      text: first?.message,
      key: `validation.${first?.kind ?? 'invalid'}`,
      params: { ...first, fieldTree: undefined } as Record<string, unknown>,
    };
  });
}
