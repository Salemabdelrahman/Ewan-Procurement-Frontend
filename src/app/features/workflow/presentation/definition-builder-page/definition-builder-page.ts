import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { HasUnsavedChanges } from '@core/auth/guards';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { IconButton } from '@shared/ui/button/icon-button/icon-button';
import { Card } from '@shared/ui/card/card';
import { NumberInput } from '@shared/ui/forms/number-input/number-input';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
import { Icon } from '@shared/ui/icon/icon';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Spinner } from '@shared/ui/spinner/spinner';
import { EmptyState } from '@shared/ui/state/empty-state/empty-state';
import { ErrorState } from '@shared/ui/state/error-state/error-state';
import { ToastService } from '@shared/ui/toast/toast-service';
import { uuid } from '@shared/utils/uuid';
import { firstValueFrom, forkJoin, map, of, switchMap } from 'rxjs';
import { WorkflowAdminGateway } from '../../application/workflow-admin-gateway';
import {
  builderProblem,
  MAXIMUM_STEPS,
  moveStep,
  newStep,
  toBuilderStep,
  toDefinitionInput,
} from '../../domain/builder-rules';
import { documentTypeKey } from '../../domain/document-type';
import { BuilderStep } from '../../domain/workflow-admin.model';
import { FailureMessage, toFailureMessage } from '../failure-message';

@Component({
  selector: 'app-definition-builder-page',
  imports: [
    Alert,
    Button,
    Card,
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    EmptyState,
    ErrorState,
    Icon,
    IconButton,
    NumberInput,
    PageHeader,
    RouterLink,
    Select,
    Spinner,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './definition-builder-page.html',
  styleUrls: ['../styles/workflow-page.scss', './definition-builder-page.scss'],
})
export class DefinitionBuilderPage implements HasUnsavedChanges {
  readonly type = input('');

  private readonly gateway = inject(WorkflowAdminGateway);
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly typeKey = computed(() => documentTypeKey(this.type()));
  protected readonly data = rxResource({
    params: () => this.type(),
    stream: ({ params }) =>
      forkJoin({
        roles: this.gateway.roles(),
        current: this.gateway.definitions().pipe(
          map((items) => items.find((item) => item.documentType === params)),
          switchMap((item) => (item ? this.gateway.definition(item.id) : of(null))),
        ),
      }),
  });
  protected readonly roles = computed(() => (this.data.hasValue() ? this.data.value().roles : []));
  protected readonly roleOptions = computed<Option<string>[]>(() =>
    this.roles().map((role) => ({
      value: role.name,
      label: role.name,
      description: role.approvers.join('، '),
    })),
  );
  protected readonly existing = computed(() =>
    this.data.hasValue() ? this.data.value().current : null,
  );
  protected readonly name = linkedSignal(() => this.existing()?.name ?? '');
  protected readonly steps = linkedSignal<readonly BuilderStep[]>(
    () => this.existing()?.steps.map((step) => toBuilderStep(step, uuid())) ?? [],
  );
  protected readonly maximumSteps = MAXIMUM_STEPS;
  protected readonly problem = computed(() => builderProblem(this.steps(), this.roles()));
  protected readonly failure = signal<FailureMessage | null>(null);
  protected readonly saving = signal(false);
  private readonly changed = signal(false);

  hasUnsavedChanges(): boolean {
    return this.changed();
  }

  protected rename(value: string): void {
    if (value !== this.name()) {
      this.name.set(value);
      this.changed.set(true);
    }
  }

  protected add(): void {
    this.update([...this.steps(), newStep(uuid())]);
  }

  protected remove(index: number): void {
    this.update(this.steps().filter((_, position) => position !== index));
  }

  protected drop(event: CdkDragDrop<readonly BuilderStep[]>): void {
    if (event.previousIndex !== event.currentIndex) {
      this.update(moveStep(this.steps(), event.previousIndex, event.currentIndex));
    }
  }

  protected patch(index: number, change: Partial<BuilderStep>): void {
    const step = this.steps()[index];
    if (Object.entries(change).every(([key, value]) => step[key as keyof BuilderStep] === value)) {
      return;
    }
    this.update(
      this.steps().map((item, position) => (position === index ? { ...item, ...change } : item)),
    );
  }

  protected async save(): Promise<void> {
    if (!this.name().trim() || this.problem()) {
      return;
    }
    this.saving.set(true);
    this.failure.set(null);
    try {
      await firstValueFrom(
        this.gateway.save(toDefinitionInput(this.type(), this.name(), this.steps())),
      );
      this.changed.set(false);
      this.toasts.success('approvals.builder.saved');
      await this.router.navigate(['/approvals/definitions']);
    } catch (error) {
      this.failure.set(toFailureMessage(mapHttpError(error)));
    } finally {
      this.saving.set(false);
    }
  }

  private update(steps: readonly BuilderStep[]): void {
    this.steps.set(steps);
    this.changed.set(true);
    this.failure.set(null);
  }
}
