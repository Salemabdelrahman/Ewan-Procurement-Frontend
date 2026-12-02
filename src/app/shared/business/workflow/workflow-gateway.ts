import { Observable } from 'rxjs';
import { WorkflowStepProgress } from './workflow-progress.model';
import {
  WorkflowDecisionCommand,
  WorkflowDecisionOutcome,
  WorkflowDefinition,
  WorkflowHistoryEntry,
  WorkflowStage,
} from './workflow.model';

/**
 * Port to the workflow service. Shared components depend on this class only;
 * the HTTP adapter lives in `features/workflow/infrastructure` and is chosen in `composition`.
 */
export abstract class WorkflowGateway {
  /** Stages and actions of the workflow attached to a document type. */
  abstract definition(key: string): Observable<WorkflowDefinition>;
  /** Stage where one document is now, with the actions allowed there. */
  abstract currentStage(entityId: string): Observable<WorkflowStage>;
  /** Decisions and comments of one document, oldest first. */
  abstract history(
    entityId: string,
    definitionId: string,
  ): Observable<readonly WorkflowHistoryEntry[]>;
  /** Every step of one request with its state (the "workflow history" screen). */
  abstract progress(entityId: string): Observable<readonly WorkflowStepProgress[]>;
  /** Sends a draft request into its workflow. */
  abstract submit(entityId: string): Observable<void>;
  /** Withdraws a draft or waiting request. */
  abstract cancel(entityId: string, reason: string): Observable<void>;
  /** Applies one action to one or several documents. */
  abstract decide(command: WorkflowDecisionCommand): Observable<readonly WorkflowDecisionOutcome[]>;
}
