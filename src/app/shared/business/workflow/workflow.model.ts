import { Tone } from '@shared/models/tone';
import { IconName } from '@shared/ui/icon/icon-registry';

/** Explicit kinds, so the colour of a button never depends on the words of its label. */
export type WorkflowActionKind =
  'submit' | 'approve' | 'reject' | 'return' | 'resubmit' | 'cancel' | 'delegate' | 'escalate';

/** Decisions a user can take on an approval task. */
export type WorkflowDecision = 'approve' | 'reject' | 'return';

export interface WorkflowDecisionEvent {
  readonly decision: WorkflowDecision;
  readonly comment: string;
}

export interface WorkflowHistoryEntry {
  readonly id: string;
  /** Known kind (gives the colour and icon). Configured workflows may only send a label. */
  readonly kind?: WorkflowActionKind;
  /** Name of the action as configured on the server, already in the user's language. */
  readonly actionLabel?: string;
  readonly stage: string;
  readonly actor: string;
  /** Set when a delegate acted for someone else. */
  readonly onBehalfOf?: string;
  readonly comment?: string;
  /** ISO date and time in UTC. */
  readonly occurredAt: string;
}

export const ACTION_STYLE: Readonly<
  Record<WorkflowActionKind, { readonly tone: Tone; readonly icon: IconName }>
> = {
  submit: { tone: 'info', icon: 'approvals' },
  approve: { tone: 'success', icon: 'check' },
  reject: { tone: 'danger', icon: 'close' },
  return: { tone: 'warning', icon: 'return' },
  resubmit: { tone: 'info', icon: 'refresh' },
  cancel: { tone: 'neutral', icon: 'minus' },
  delegate: { tone: 'brand', icon: 'user' },
  escalate: { tone: 'warning', icon: 'alert' },
};

export const UNKNOWN_ACTION_STYLE = { tone: 'neutral', icon: 'comment' } as const satisfies {
  readonly tone: Tone;
  readonly icon: IconName;
};

// ----- Configured workflows (stages and actions defined on the server per document type)

/** Text that the server sends in both languages. */
export interface LocalizedName {
  readonly nameAr: string;
  readonly nameEn: string;
}

export interface WorkflowAction extends LocalizedName {
  readonly id: string;
  readonly stageId: string;
  /** Known meaning, when the server sends one. Unknown actions use the neutral style. */
  readonly kind?: WorkflowActionKind;
  /** Hidden from users without this permission. */
  readonly permission?: string;
  readonly commentRequired: boolean;
}

export interface WorkflowStage extends LocalizedName {
  readonly id: string;
  readonly definitionId: string;
  /** Business status of the documents in this stage. `null` means "all stages" (no filter). */
  readonly statusId: string | null;
  /** Workflow status id of the stage, used together with `statusId` to filter lists. */
  readonly workflowStatusId: string | null;
  readonly actions: readonly WorkflowAction[];
}

export interface WorkflowStageGroup extends LocalizedName {
  readonly id: string;
  readonly stages: readonly WorkflowStage[];
}

export interface WorkflowDefinition {
  readonly key: string;
  /** `grouped` shows a row of groups above the stages (the "level 2" workflows). */
  readonly layout: 'flat' | 'grouped';
  /** Name of the document field that holds the business status. */
  readonly statusField: string;
  readonly groups: readonly WorkflowStageGroup[];
}

/** One document the user selected. `code` is what the user reads in messages. */
export interface WorkflowEntityRef {
  readonly id: string;
  readonly code: string;
}

export interface WorkflowDecisionCommand {
  readonly entities: readonly WorkflowEntityRef[];
  readonly stageId: string;
  readonly actionId: string;
  readonly comment: string;
  /** Same value for every retry of one user action, so the server applies it once. */
  readonly requestId: string;
}

/** Result for one document of a decision on several documents. */
export interface WorkflowDecisionOutcome {
  readonly entityId: string;
  readonly code: string;
  readonly changed: boolean;
}

export interface WorkflowCriterion {
  readonly field: string;
  readonly value: string;
}

/** What a list page needs to show the documents of the selected stage. */
export interface WorkflowStageFilter {
  readonly definitionId: string;
  readonly stage: WorkflowStage;
  /** Empty for "all stages". */
  readonly criteria: readonly WorkflowCriterion[];
}

/** Field that the existing ERP lists use for the workflow status. */
export const WORKFLOW_STATUS_FIELD = 'WorkFlowStatusId';

export function toStageFilter(
  definition: WorkflowDefinition,
  stage: WorkflowStage,
): WorkflowStageFilter {
  const criteria: WorkflowCriterion[] = [];
  if (stage.statusId !== null) {
    criteria.push({ field: definition.statusField, value: stage.statusId });
    if (stage.workflowStatusId !== null) {
      criteria.push({ field: WORKFLOW_STATUS_FIELD, value: stage.workflowStatusId });
    }
  }
  return { definitionId: stage.definitionId, stage, criteria };
}

export function localName(item: LocalizedName, language: string): string {
  return language === 'en' ? item.nameEn || item.nameAr : item.nameAr || item.nameEn;
}
