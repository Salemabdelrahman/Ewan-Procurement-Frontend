import { Component, ElementRef, input, model, signal, viewChild } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconButton } from '../../button/icon-button/icon-button';
import { Icon } from '../../icon/icon';
import { FieldControl } from '../field-control';
import { FormFieldLayout } from '../form-field/form-field';

@Component({
  selector: 'app-password-input',
  imports: [FormFieldLayout, Icon, IconButton, TranslocoPipe],
  templateUrl: './password-input.html',
  styleUrl: './password-input.scss',
})
export class PasswordInput extends FieldControl implements FormValueControl<string> {
  readonly value = model('');
  readonly autocomplete = input<'current-password' | 'new-password'>('current-password');

  protected readonly visible = signal(false);
  private readonly element = viewChild.required<ElementRef<HTMLInputElement>>('input');

  focus(options?: FocusOptions): void {
    this.element().nativeElement.focus(options);
  }
}
