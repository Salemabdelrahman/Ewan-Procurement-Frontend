import {
  BuilderStep,
  DefinitionInput,
  NO_SKIP_CONDITION,
  StepTemplate,
} from './workflow-admin.model';

export const DEFAULT_SLA_HOURS = 24;

/** The same step twice in a row would ask the same person twice: not allowed. */
export function hasConsecutiveDuplicates(steps: readonly { templateId: string }[]): boolean {
  return steps.some((step, index) => index > 0 && step.templateId === steps[index - 1].templateId);
}

export function canAppend(steps: readonly BuilderStep[], template: StepTemplate): boolean {
  return steps.at(-1)?.templateId !== template.id;
}

export function newStep(template: StepTemplate, key: string): BuilderStep {
  return {
    key,
    templateId: template.id,
    name: template.name,
    executionMode: template.executionMode,
    slaHours: DEFAULT_SLA_HOURS,
    mandatory: true,
    skipConditionId: NO_SKIP_CONDITION,
    targetUnitIds: [],
  };
}

/** Moves a step; returns `null` when the new order would put the same step twice in a row. */
export function moveStep(
  steps: readonly BuilderStep[],
  from: number,
  to: number,
): BuilderStep[] | null {
  const next = [...steps];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return hasConsecutiveDuplicates(next) ? null : next;
}

/** Removing a step can bring two equal steps together; that removal is refused too. */
export function removeStep(steps: readonly BuilderStep[], index: number): BuilderStep[] | null {
  const next = steps.filter((_, position) => position !== index);
  return hasConsecutiveDuplicates(next) ? null : next;
}

export type BuilderProblem = 'noSteps' | 'consecutive' | 'sla' | 'units';

/** First reason the workflow cannot be saved yet, or `null`. */
export function builderProblem(steps: readonly BuilderStep[]): BuilderProblem | null {
  if (!steps.length) {
    return 'noSteps';
  }
  if (hasConsecutiveDuplicates(steps)) {
    return 'consecutive';
  }
  if (steps.some((step) => !step.slaHours || step.slaHours < 1)) {
    return 'sla';
  }
  if (steps.some((step) => step.executionMode === 'units' && !step.targetUnitIds.length)) {
    return 'units';
  }
  return null;
}

export function toDefinitionInput(
  header: { code: string; name: string; description: string },
  steps: readonly BuilderStep[],
): DefinitionInput {
  return {
    code: header.code.trim(),
    name: header.name.trim(),
    description: header.description.trim(),
    steps: steps.map((step, index) => ({
      templateId: step.templateId,
      order: index + 1,
      slaHours: step.slaHours ?? DEFAULT_SLA_HOURS,
      mandatory: step.mandatory,
      skipConditionId: step.skipConditionId,
      targetUnitIds: step.executionMode === 'units' ? step.targetUnitIds : [],
    })),
  };
}
