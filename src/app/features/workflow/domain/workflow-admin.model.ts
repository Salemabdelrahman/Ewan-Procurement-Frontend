/** A workflow as listed on the management screen. */
export interface WorkflowDefinitionSummary {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly description: string;
  readonly isActive: boolean;
}

/**
 * How the approver of a step is found. `units` steps are done by the managers of the units
 * chosen in the builder; the others are resolved by the server (direct manager, role...).
 */
export type StepExecutionMode = 'resolved' | 'units';

/** A step that can be added to a workflow ("Direct manager", "Finance department"...). */
export interface StepTemplate {
  readonly id: string;
  readonly name: string;
  readonly executionMode: StepExecutionMode;
}

export interface SkipCondition {
  readonly id: string;
  readonly name: string;
}

/** `id` of the "no condition" entry. */
export const NO_SKIP_CONDITION = '0';

/** A kind of request a workflow can be attached to. */
export interface RequestType {
  readonly id: string;
  readonly name: string;
}

export interface UnitOption {
  readonly id: string;
  readonly name: string;
  /** 0 for a top-level unit; used to indent the list. */
  readonly depth: number;
}

/** One step of a saved workflow, as the steps dialog shows it. */
export interface DefinitionStep {
  readonly order: number;
  readonly name: string;
  readonly slaHours: number;
  readonly mandatory: boolean;
  readonly skipCondition: string | null;
  readonly targetUnits: readonly string[];
}

/** One step while a workflow is being built. */
export interface BuilderStep {
  /** Stable key for the list, since the same template can appear twice (not in a row). */
  readonly key: string;
  readonly templateId: string;
  readonly name: string;
  readonly executionMode: StepExecutionMode;
  readonly slaHours: number | null;
  readonly mandatory: boolean;
  readonly skipConditionId: string;
  readonly targetUnitIds: readonly string[];
}

export interface DefinitionInput {
  readonly code: string;
  readonly name: string;
  readonly description: string;
  readonly steps: readonly {
    readonly templateId: string;
    readonly order: number;
    readonly slaHours: number;
    readonly mandatory: boolean;
    readonly skipConditionId: string;
    readonly targetUnitIds: readonly string[];
  }[];
}
