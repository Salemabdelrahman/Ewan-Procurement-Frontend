import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { form, FormField, minError, required } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { HasUnsavedChanges } from '@core/auth/guards';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { IconButton } from '@shared/ui/button/icon-button/icon-button';
import { Card } from '@shared/ui/card/card';
import { Checkbox } from '@shared/ui/forms/checkbox/checkbox';
import { NumberInput } from '@shared/ui/forms/number-input/number-input';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
import { Icon } from '@shared/ui/icon/icon';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { EmptyState } from '@shared/ui/state/empty-state/empty-state';
import { ToastService } from '@shared/ui/toast/toast-service';
import { uuid } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { WorkflowAdminGateway } from '../../application/workflow-admin-gateway';
import {
  builderProblem,
  canAppend,
  moveStep,
  newStep,
  removeStep,
  toDefinitionInput,
} from '../../domain/builder-rules';
import { BuilderStep, StepTemplate } from '../../domain/workflow-admin.model';

/** Builds a workflow: pick steps, order them by dragging, set time limit, condition and units. */
@Component({
  selector: 'app-definition-builder-page',
  imports: [
    Alert,
    Button,
    Card,
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    Checkbox,
    EmptyState,
    FormField,
    Icon,
    IconButton,
    NumberInput,
    PageHeader,
    Select,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './definition-builder-page.html',
  styleUrls: ['../styles/workflow-page.scss', './definition-builder-page.scss'],
})
export class DefinitionBuilderPage implements HasUnsavedChanges {
  private readonly gateway = inject(WorkflowAdminGateway);
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly templates = rxResource({ stream: () => this.gateway.stepTemplates() });
  protected readonly conditions = rxResource({ stream: () => this.gateway.skipConditions() });
  protected readonly units = rxResource({ stream: () => this.gateway.units() });
  protected readonly conditionOptions = computed<Option<string>[]>(() =>
    (this.conditions.value() ?? []).map((condition) => ({
      value: condition.id,
      label: condition.name,
    })),
  );

  protected readonly header = form(signal({ code: '', name: '', description: '' }), (path) => {
    required(path.code);
    required(path.name);
  });
  protected readonly steps = signal<readonly BuilderStep[]>([]);
  protected readonly problem = computed(() => builderProblem(this.steps()));
  protected readonly blocked = signal<string | null>(null);
  protected readonly saving = signal(false);
  private saved = false;

  hasUnsavedChanges(): boolean {
    const { code, name, description } = this.header().value();
    return !this.saved && (this.steps().length > 0 || !!(code || name || description));
  }

  /** The step fields are not a signal form, so the time-limit error is built by hand. */
  protected slaErrors(step: BuilderStep) {
    return step.slaHours && step.slaHours >= 1 ? [] : [minError(1)];
  }

  protected canAdd(template: StepTemplate): boolean {
    return canAppend(this.steps(), template);
  }

  protected add(template: StepTemplate): void {
    if (this.canAdd(template)) {
      this.steps.update((steps) => [...steps, newStep(template, uuid())]);
      this.blocked.set(null);
    }
  }

  protected remove(index: number): void {
    const next = removeStep(this.steps(), index);
    this.apply(next);
  }

  protected drop(event: CdkDragDrop<readonly BuilderStep[]>): void {
    if (event.previousIndex !== event.currentIndex) {
      this.apply(moveStep(this.steps(), event.previousIndex, event.currentIndex));
    }
  }

  protected patch(index: number, change: Partial<BuilderStep>): void {
    this.steps.update((steps) =>
      steps.map((step, position) => (position === index ? { ...step, ...change } : step)),
    );
  }

  protected toggleUnit(index: number, unitId: string, selected: boolean): void {
    const step = this.steps()[index];
    const ids = new Set(step.targetUnitIds);
    if (selected) {
      ids.add(unitId);
    } else {
      ids.delete(unitId);
    }
    this.patch(index, { targetUnitIds: [...ids] });
  }

  protected async save(): Promise<void> {
    this.header().markAsTouched();
    if (this.header().invalid() || this.problem()) {
      return;
    }
    this.saving.set(true);
    try {
      await firstValueFrom(
        this.gateway.createDefinition(toDefinitionInput(this.header().value(), this.steps())),
      );
      this.saved = true;
      this.toasts.success('approvals.builder.saved');
      await this.router.navigate(['/approvals/definitions']);
    } catch {
      this.toasts.error('approvals.builder.saveFailed');
    } finally {
      this.saving.set(false);
    }
  }

  private apply(next: BuilderStep[] | null): void {
    if (next) {
      this.steps.set(next);
      this.blocked.set(null);
    } else {
      this.blocked.set('approvals.builder.problems.consecutive');
    }
  }
}
