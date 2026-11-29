import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, required, validate } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '../button/button';
import { TextArea } from '../forms/text-area';
import { uniqueId } from '@shared/utils/uuid';
import { DialogShell } from './dialog-shell';

export interface ReasonOptions {
  readonly titleKey: string;
  readonly messageKey?: string;
  readonly params?: Record<string, unknown>;
  readonly labelKey?: string;
  readonly confirmKey?: string;
  readonly tone?: 'brand' | 'danger' | 'warning';
  /** Reject and return need a reason; approve may leave it empty. Default true. */
  readonly required?: boolean;
}

/** Asks for a written reason before an action such as reject or return for correction. */
@Component({
  selector: 'app-reason-dialog',
  imports: [Button, DialogShell, FormField, FormRoot, TextArea, TranslocoPipe],
  template: `
    <app-dialog-shell
      [heading]="data.titleKey | transloco: data.params"
      [tone]="tone"
      icon="comment"
    >
      <form class="form" [id]="formId" [formRoot]="form">
        @if (data.messageKey; as key) {
          <p>{{ key | transloco: data.params }}</p>
        }
        <app-text-area
          [label]="data.labelKey ?? 'ui.reason.label' | transloco"
          [rows]="4"
          [formField]="form.reason"
        />
      </form>
      <ng-container dialogActions>
        <button appButton type="button" (click)="ref.close()">
          {{ 'common.cancel' | transloco }}
        </button>
        <button
          appButton
          type="submit"
          [attr.form]="formId"
          [variant]="tone === 'danger' ? 'danger' : 'primary'"
        >
          {{ data.confirmKey ?? 'common.confirm' | transloco }}
        </button>
      </ng-container>
    </app-dialog-shell>
  `,
  styles: `
    .form {
      display: grid;
      gap: var(--space-4);
    }
  `,
})
export class ReasonDialog {
  protected readonly data = inject<ReasonOptions>(DIALOG_DATA);
  protected readonly ref = inject<DialogRef<string>>(DialogRef);
  protected readonly tone = this.data.tone ?? 'brand';
  protected readonly formId = uniqueId('reason-form');

  protected readonly form = form(
    signal({ reason: '' }),
    (path) => {
      required(path.reason, { when: () => this.data.required ?? true });
      maxLength(path.reason, 500);
      validate(path.reason, ({ value }) =>
        value().length > 0 && !value().trim() ? { kind: 'required' } : undefined,
      );
    },
    {
      submission: {
        action: async (field) => {
          this.ref.close(field.reason().value().trim());
        },
      },
    },
  );
}
