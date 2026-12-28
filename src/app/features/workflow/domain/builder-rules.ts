import { ApproverRole, BuilderStep, DefinitionInput, DefinitionStep } from './workflow-admin.model';

export const DEFAULT_SLA_HOURS = 24;
export const MAXIMUM_SLA_HOURS = 8760;
export const MAXIMUM_STEPS = 20;

export type BuilderProblem = 'noSteps' | 'name' | 'role' | 'quorum' | 'sla' | 'allConditional';

export function newStep(key: string): BuilderStep {
  return {
    key,
    name: '',
    role: null,
    requiredApprovals: 1,
    slaHours: DEFAULT_SLA_HOURS,
    minimumAmount: null,
  };
}

export function toBuilderStep(step: DefinitionStep, key: string): BuilderStep {
  return {
    key,
    name: step.name,
    role: step.role,
    requiredApprovals: step.requiredApprovals,
    slaHours: step.slaHours,
    minimumAmount: step.minimumAmount,
  };
}

export function moveStep(
  steps: readonly BuilderStep[],
  from: number,
  to: number,
): readonly BuilderStep[] {
  const next = [...steps];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

export function builderProblem(
  steps: readonly BuilderStep[],
  roles: readonly ApproverRole[],
): BuilderProblem | null {
  if (!steps.length) {
    return 'noSteps';
  }
  if (steps.some((step) => !step.name.trim())) {
    return 'name';
  }
  if (steps.some((step) => !step.role)) {
    return 'role';
  }
  const approvers = new Map(roles.map((role) => [role.name, role.approvers.length]));
  if (
    steps.some(
      (step) =>
        !step.requiredApprovals ||
        step.requiredApprovals < 1 ||
        step.requiredApprovals > (approvers.get(step.role ?? '') ?? 0),
    )
  ) {
    return 'quorum';
  }
  if (
    steps.some((step) => !step.slaHours || step.slaHours < 1 || step.slaHours > MAXIMUM_SLA_HOURS)
  ) {
    return 'sla';
  }
  return steps.every((step) => step.minimumAmount !== null) ? 'allConditional' : null;
}

export function toDefinitionInput(
  documentType: string,
  name: string,
  steps: readonly BuilderStep[],
): DefinitionInput {
  return {
    documentType,
    name: name.trim(),
    steps: steps.map((step, index) => ({
      order: index + 1,
      name: step.name.trim(),
      role: step.role ?? '',
      requiredApprovals: step.requiredApprovals ?? 1,
      slaHours: step.slaHours ?? DEFAULT_SLA_HOURS,
      minimumAmount: step.minimumAmount,
    })),
  };
}
