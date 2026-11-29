import { Component, ElementRef, input, model, signal, viewChild } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconButton } from '../button/icon-button';
import { Icon } from '../icon/icon';
import { FieldControl } from './field-control';
import { FormFieldLayout } from './form-field';

@Component({
  selector: 'app-password-input',
  imports: [FormFieldLayout, Icon, IconButton, TranslocoPipe],
  template: `
    <app-form-field [control]="this">
      <span class="app-control-wrap">
        <span class="app-control-affix app-control-affix--start"><app-icon name="lock" /></span>
        <input
          #input
          class="app-control input"
          [id]="inputId()"
          [type]="visible() ? 'text' : 'password'"
          [name]="name()"
          [autocomplete]="autocomplete()"
          [placeholder]="placeholder()"
          [value]="value()"
          [disabled]="disabled()"
          [readonly]="readonly()"
          [attr.aria-required]="required() || null"
          [attr.aria-invalid]="showErrors() || null"
          [attr.aria-describedby]="describedBy()"
          (input)="value.set(input.value)"
          (blur)="touch.emit()"
        />
        <span class="app-control-affix app-control-affix--end">
          <button
            appIconButton
            [icon]="visible() ? 'eye-off' : 'eye'"
            [label]="(visible() ? 'ui.password.hide' : 'ui.password.show') | transloco"
            [attr.aria-pressed]="visible()"
            (click)="visible.set(!visible())"
          ></button>
        </span>
      </span>
    </app-form-field>
  `,
  styles: `
    :host {
      display: block;
    }

    .input {
      padding-inline: 2.5rem 2.75rem;
    }
  `,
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
