import { Component, ElementRef, input, model, viewChild } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { FieldControl } from '../field-control';
import { FormFieldLayout } from '../form-field/form-field';

@Component({
  selector: 'app-text-area',
  imports: [FormFieldLayout],
  templateUrl: './text-area.html',
  styleUrl: './text-area.scss',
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
