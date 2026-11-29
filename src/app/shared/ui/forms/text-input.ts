import { booleanAttribute, Component, ElementRef, input, model, viewChild } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { Icon } from '../icon/icon';
import { IconName } from '../icon/icon-registry';
import { FieldControl } from './field-control';
import { FormFieldLayout } from './form-field';

@Component({
  selector: 'app-text-input',
  imports: [FormFieldLayout, Icon],
  template: `
    <app-form-field [control]="this">
      <span class="app-control-wrap">
        @if (icon(); as name) {
          <span class="app-control-affix app-control-affix--start">
            <app-icon [name]="name" />
          </span>
        }
        <input
          #input
          class="app-control"
          [class.with-icon]="icon()"
          [class.ltr]="ltr()"
          [id]="inputId()"
          [type]="type()"
          [name]="name()"
          [attr.autocomplete]="autocomplete() || null"
          [attr.maxlength]="maxLength() ?? null"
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
      </span>
    </app-form-field>
  `,
  styles: `
    :host {
      display: block;
    }

    .with-icon {
      padding-inline-start: 2.5rem;
    }

    .ltr {
      direction: ltr;
    }

    /* The text reads left to right but still starts on the Arabic side, next to the icon. */
    .with-icon.ltr {
      padding-inline: 2.5rem;
    }

    :host-context([dir='rtl']) .ltr {
      text-align: end;
    }
  `,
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
