import { DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { DateInput } from '@shared/ui/forms/date-input/date-input';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom, Observable } from 'rxjs';
import { ApprovalInboxGateway } from '../../application/approval-inbox-gateway';
import { FailureMessage, toFailureMessage } from '../failure-message';

@Component({
  selector: 'app-delegation-dialog',
  imports: [Alert, Button, DateInput, DialogShell, FormField, FormRoot, Select, TranslocoPipe],
  templateUrl: './delegation-dialog.html',
  styleUrl: './delegation-dialog.scss',
})
export class DelegationDialog {
  private readonly gateway = inject(ApprovalInboxGateway);
  protected readonly ref = inject<DialogRef<void>>(DialogRef);
  protected readonly formId = uniqueId('delegation-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);
  protected readonly today = localDate(new Date());

  protected readonly delegations = rxResource({ stream: () => this.gateway.delegations() });
  protected readonly people = rxResource({ stream: () => this.gateway.people() });
  protected readonly options = computed<Option<string>[]>(() =>
    (this.people.hasValue() ? this.people.value() : []).map((person) => ({
      value: person.id,
      label: person.name,
      description: person.userName,
    })),
  );
  protected readonly rows = computed(() =>
    (this.delegations.hasValue() ? this.delegations.value() : []).map((item) => ({
      ...item,
      fromDay: localDate(new Date(item.from)),
      toDay: localDate(new Date(item.to)),
    })),
  );

  private readonly model = signal({ delegateId: null as string | null, from: this.today, to: '' });
  protected readonly form = form(
    this.model,
    (path) => {
      required(path.delegateId);
      required(path.from);
      required(path.to);
    },
    {
      submission: {
        action: async () => {
          const { delegateId, from, to } = this.model();
          await this.run(() =>
            this.gateway.delegate({
              delegateId: delegateId ?? '',
              from: new Date(`${from}T00:00:00`).toISOString(),
              to: new Date(`${to}T23:59:59`).toISOString(),
            }),
          );
          return undefined;
        },
      },
    },
  );

  protected revoke(id: string): void {
    void this.run(() => this.gateway.revokeDelegation(id));
  }

  private async run(action: () => Observable<void>): Promise<void> {
    this.saving.set(true);
    this.failure.set(null);
    try {
      await firstValueFrom(action());
      this.delegations.reload();
    } catch (error) {
      this.failure.set(toFailureMessage(mapHttpError(error)));
    } finally {
      this.saving.set(false);
    }
  }
}

function localDate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
