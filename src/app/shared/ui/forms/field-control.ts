import { booleanAttribute, computed, Directive, input, output } from '@angular/core';
import type { ValidationError } from '@angular/forms/signals';
import { uniqueId } from '@shared/utils/uuid';

/**
 * State shared by every form component. Signal Forms fills `errors`, `touched`, `disabled`…
 * through `[formField]`; without a form the same inputs can be bound by hand.
 */
@Directive()
export abstract class FieldControl {
  readonly label = input('');
  readonly hint = input('');
  readonly placeholder = input('');
  readonly inputId = input(uniqueId('field'));

  readonly name = input('');
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);
  readonly touched = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly touch = output();

  readonly showErrors = computed(() => this.touched() && this.errors().length > 0);
  readonly describedBy = computed(() =>
    this.showErrors() ? `${this.inputId()}-error` : this.hint() ? `${this.inputId()}-hint` : null,
  );
}
