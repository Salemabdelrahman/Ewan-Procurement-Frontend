import { Component, ElementRef, model, viewChild } from '@angular/core';
import type { FormCheckboxControl } from '@angular/forms/signals';
import { FieldControl } from './field-control';

@Component({
  selector: 'app-switch',
  template: `
    <label class="row">
      <input
        #input
        class="u-visually-hidden"
        type="checkbox"
        role="switch"
        [id]="inputId()"
        [name]="name()"
        [checked]="checked()"
        [disabled]="disabled()"
        (change)="checked.set(input.checked)"
        (blur)="touch.emit()"
      />
      <span class="track" aria-hidden="true"></span>
      <span>{{ label() }}</span>
    </label>
  `,
  styles: `
    :host {
      display: inline-block;
    }

    .row {
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      cursor: pointer;
    }

    .track {
      position: relative;
      width: 2.5rem;
      height: 1.375rem;
      border-radius: var(--radius-pill);
      background: var(--color-border-strong);
      transition: background-color var(--duration-base);
    }

    .track::after {
      position: absolute;
      width: 1rem;
      height: 1rem;
      border-radius: 50%;
      background: var(--color-surface);
      content: '';
      inset-block-start: 0.1875rem;
      inset-inline-start: 0.1875rem;
      transition: inset-inline-start var(--duration-base);
    }

    input:checked + .track {
      background: var(--color-primary);
    }

    input:checked + .track::after {
      inset-inline-start: 1.3125rem;
    }

    input:focus-visible + .track {
      outline: 2px solid var(--color-primary);
      outline-offset: 2px;
    }

    .row:has(:disabled) {
      cursor: not-allowed;
      opacity: 0.6;
    }
  `,
})
export class Switch extends FieldControl implements FormCheckboxControl {
  readonly checked = model(false);

  private readonly element = viewChild.required<ElementRef<HTMLInputElement>>('input');

  focus(options?: FocusOptions): void {
    this.element().nativeElement.focus(options);
  }
}
