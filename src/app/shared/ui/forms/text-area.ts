import { Component, ElementRef, input, model, viewChild } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { FieldControl } from './field-control';
import { FormFieldLayout } from './form-field';

@Component({
  selector: 'app-text-area',
  imports: [FormFieldLayout],
  template: `
    <app-form-field [control]="this">
      <textarea
        #input
        class="app-control"
        [id]="inputId()"
        [name]="name()"
        [rows]="rows()"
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
      ></textarea>
      @if (maxLength(); as max) {
        <span class="counter u-numeric" aria-hidden="true">{{ value().length }} / {{ max }}</span>
      }
    </app-form-field>
  `,
  styles: `
    :host {
      display: block;
    }

    textarea {
      display: block;
      resize: vertical;
    }

    .counter {
      display: block;
      margin-block-start: 0.125rem;
      color: var(--color-text-muted);
      direction: ltr;
      font-size: var(--text-xs);
      text-align: end;
    }
  `,
})
export class TextArea extends FieldControl implements FormValueControl<string> {
  readonly value = model('');
  readonly rows = input(3);
  readonly maxLength = input<number | undefined>(undefined);

  private readonly element = viewChild.required<ElementRef<HTMLTextAreaElement>>('input');

  focus(options?: FocusOptions): void {
    this.element().nativeElement.focus(options);
  }
}
