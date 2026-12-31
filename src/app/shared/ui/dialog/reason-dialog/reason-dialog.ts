import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, required, validate } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '../../button/button';
import { TextArea } from '../../forms/text-area/text-area';
import { uniqueId } from '@shared/utils/uuid';
import { DialogShell } from '../dialog-shell/dialog-shell';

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
  templateUrl: './reason-dialog.html',
  styleUrl: './reason-dialog.scss',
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
