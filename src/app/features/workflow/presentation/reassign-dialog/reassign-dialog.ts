import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { TextArea } from '@shared/ui/forms/text-area/text-area';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { ApprovalInboxGateway } from '../../application/approval-inbox-gateway';
import { PendingRequest } from '../../domain/pending-request.model';
import { toFailureMessage, FailureMessage } from '../failure-message';

export interface ReassignDialogData {
  readonly request: PendingRequest;
}

@Component({
  selector: 'app-reassign-dialog',
  imports: [Alert, Button, DialogShell, FormField, FormRoot, Select, TextArea, TranslocoPipe],
  templateUrl: './reassign-dialog.html',
  styleUrl: './reassign-dialog.scss',
})
export class ReassignDialog {
  protected readonly data = inject<ReassignDialogData>(DIALOG_DATA);
  private readonly gateway = inject(ApprovalInboxGateway);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  protected readonly formId = uniqueId('reassign-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected readonly people = rxResource({
    stream: () => this.gateway.assignees(this.data.request),
  });
  protected readonly options = computed<Option<string>[]>(() =>
    (this.people.hasValue() ? this.people.value() : []).map((person) => ({
      value: person.id,
      label: person.name,
      description: person.userName,
    })),
  );

  protected readonly form = form(
    signal({ assigneeId: null as string | null, reason: '' }),
    (path) => {
      required(path.assigneeId);
      required(path.reason);
    },
    {
      submission: {
        action: async (field) => {
          this.saving.set(true);
          this.failure.set(null);
          try {
            await firstValueFrom(
              this.gateway.reassign(
                this.data.request,
                field.assigneeId().value() ?? '',
                field.reason().value().trim(),
              ),
            );
            this.ref.close(true);
          } catch (error) {
            this.failure.set(toFailureMessage(mapHttpError(error)));
          } finally {
            this.saving.set(false);
          }
          return undefined;
        },
      },
    },
  );
}
