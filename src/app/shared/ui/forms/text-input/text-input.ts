import { booleanAttribute, Component, ElementRef, input, model, viewChild } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { Icon } from '../../icon/icon';
import { IconName } from '../../icon/icon-registry';
import { FieldControl } from '../field-control';
import { FormFieldLayout } from '../form-field/form-field';

@Component({
  selector: 'app-text-input',
  imports: [FormFieldLayout, Icon],
  templateUrl: './text-input.html',
  styleUrl: './text-input.scss',
})
export class TextInput extends FieldControl implements FormValueControl<string> {
  readonly value = model('');
  readonly type = input<'text' | 'email' | 'tel' | 'url'>('text');
  readonly autocomplete = input('');
  readonly icon = input<IconName>();
  readonly maxLength = input<number | undefined>(undefined);
  /** For codes, emails and IBANs, which are read left to right in both languages. */
  readonly ltr = input(false, { transform: booleanAttribute });

  private readonly element = viewChild.required<ElementRef<HTMLInputElement>>('input');

  focus(options?: FocusOptions): void {
    this.element().nativeElement.focus(options);
  }
}
