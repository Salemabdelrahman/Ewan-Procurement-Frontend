/**
 * Shapes of the procurement Workflow API (roadmap, Phase 3).
 * TODO: the roadmap lists the endpoints but not the payloads. Every field here is an assumption
 * to confirm with the backend; only this file and workflow.mapper.ts change when they are known.
 */

/** Decisions available on a task. TODO: confirm the names the API uses. */
export type TaskDecisionDto = 'approve' | 'reject' | 'return';

/** One item of `GET /workflow/tasks/my`. */
export interface WorkflowTaskDto {
  readonly id: string;
  readonly instanceId: string;
  /** Id of the document (requisition, purchase order, ...) the task is about. */
  readonly documentId: string;
  readonly documentNumber?: string | null;
  readonly definitionId?: string | null;
  readonly stepId?: string | null;
  readonly stepNameAr?: string | null;
  readonly stepNameEn?: string | null;
  /** TODO: if the API does not send it, all three decisions are offered and the server decides. */
  readonly allowedDecisions?: readonly TaskDecisionDto[] | null;
  /** TODO: confirm whether a reason is required for approve as well. */
  readonly commentRequiredFor?: readonly TaskDecisionDto[] | null;
  // TODO: fields used by the pending requests screen; confirm names with the backend.
  readonly documentTypeName?: string | null;
  readonly requesterName?: string | null;
  readonly unitId?: string | null;
  readonly unitName?: string | null;
  readonly stepStatusName?: string | null;
  readonly createdAtUtc?: string | null;
  readonly dueAtUtc?: string | null;
  /** True for managers, who may hand the task to someone else in their unit. */
  readonly canDelegate?: boolean | null;
  /** False when the step may only be approved. Missing means it can be rejected. */
  readonly canReject?: boolean | null;
}

/** TODO: confirm whether `tasks/my` is paged (`{ items }`) or a plain array. Both are accepted. */
export type MyTasksResponseDto =
  readonly WorkflowTaskDto[] | { readonly items: readonly WorkflowTaskDto[] };

/** Body of `POST /workflow/tasks/{id}/approve|reject|return`. TODO: confirm field names. */
export interface TaskDecisionRequestDto {
  readonly comment: string;
}

/** One item of `GET /workflow/instances/{id}/history`. */
export interface HistoryEntryDto {
  readonly id: string;
  /** TODO: confirm the action codes; unknown ones are shown with their name only. */
  readonly action: string;
  readonly actionNameAr?: string | null;
  readonly actionNameEn?: string | null;
  readonly stepNameAr?: string | null;
  readonly stepNameEn?: string | null;
  readonly actorName: string;
  readonly onBehalfOfName?: string | null;
  readonly comment?: string | null;
  readonly occurredAtUtc: string;
}
