import { Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Icon } from '../icon/icon';
import { FieldControl } from './field-control';

/** Label, hint and error around one control. */
@Component({
  selector: 'app-form-field',
  imports: [Icon, TranslocoPipe],
  template: `
    @let field = control();
    @if (field.label()) {
      <label class="label" [for]="field.inputId()" [id]="field.inputId() + '-label'">
        {{ field.label() }}
        @if (field.required()) {
          <span class="required" aria-hidden="true">*</span>
        }
      </label>
    }
    <ng-content />
    @if (field.showErrors()) {
      <p class="error" role="alert" [id]="field.inputId() + '-error'">
        <app-icon name="alert" [size]="14" />
        {{ error().text ?? (error().key | transloco: error().params) }}
      </p>
    } @else if (field.hint()) {
      <p class="hint" [id]="field.inputId() + '-hint'">{{ field.hint() }}</p>
    }
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }

    .label {
      display: block;
      margin-block-end: var(--space-1);
      color: var(--color-text-strong);
      font-size: var(--text-sm);
      font-weight: 600;
    }

    .required {
      color: var(--color-danger-text);
    }

    .hint,
    .error {
      display: flex;
      align-items: center;
      gap: var(--space-1);
      margin-block-start: var(--space-1);
      font-size: var(--text-xs);
    }

    .hint {
      color: var(--color-text-muted);
    }

    .error {
      color: var(--color-danger-text);
    }
  `,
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
