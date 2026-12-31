/** State of one step of a request, as the history screen shows it. */
export type WorkflowStepState = 'approved' | 'pending' | 'rejected' | 'skipped';

/** One assignee of a parallel step (several people must act on the same step). */
export interface WorkflowStepTask {
  readonly id: string;
  readonly assignee: string;
  readonly state: 'completed' | 'pending' | 'rejected';
  /** ISO date and time in UTC. */
  readonly actedAt?: string;
  readonly comment?: string;
}

export interface WorkflowStepProgress {
  readonly id: string;
  readonly name: string;
  readonly state: WorkflowStepState;
  /** Status text sent by the server ("تمت الموافقة"); a translated default is used otherwise. */
  readonly statusLabel?: string;
  readonly actor?: string;
  /** ISO date and time in UTC. */
  readonly actedAt?: string;
  readonly comment?: string;
  readonly parallel: boolean;
  readonly tasks: readonly WorkflowStepTask[];
}

/** Life of a request from the requester's side. Decides which row actions are offered. */
export type WorkflowRequestStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'cancelled';

/** Index of the step that waits now: the first pending one. */
export function currentStepIndex(steps: readonly WorkflowStepProgress[]): number {
  return steps.findIndex((step) => step.state === 'pending');
}
