import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { WORKFLOW_API_URL } from '@core/config/workflow-api-url.token';
import { AppError } from '@core/errors/app-error';
import { HANDLE_ERROR_LOCALLY, withIdempotencyKey } from '@core/http/http-context';
import { WorkflowGateway } from '@shared/business/workflow/workflow-gateway';
import {
  WorkflowDecisionCommand,
  WorkflowDecisionOutcome,
  WorkflowDefinition,
  WorkflowEntityRef,
  WorkflowHistoryEntry,
  WorkflowStage,
} from '@shared/business/workflow/workflow.model';
import {
  catchError,
  forkJoin,
  map,
  Observable,
  of,
  shareReplay,
  switchMap,
  throwError,
} from 'rxjs';
import {
  HistoryEntryDto,
  MyTasksResponseDto,
  TaskDecisionRequestDto,
  WorkflowTaskDto,
} from './workflow.dto';
import { WorkflowStepProgress } from '@shared/business/workflow/workflow-progress.model';
import { emptyStage, isTaskDecision, toHistoryEntry, toStage, toTasks } from './workflow.mapper';

/**
 * Adapter for the procurement Workflow API:
 *   GET  /workflow/tasks/my
 *   POST /workflow/tasks/{id}/approve | reject | return
 *   GET  /workflow/instances/{id}/history
 * The shared components speak about documents; this class finds the task or instance behind them.
 */
@Injectable()
export class WorkflowApiGateway extends WorkflowGateway {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${inject(WORKFLOW_API_URL).replace(/\/+$/, '')}/workflow`;
  private readonly language = inject(TranslocoService);

  override definition(key: string): Observable<WorkflowDefinition> {
    // TODO: the roadmap has no endpoint for the stages of a document type (the stage tabs of
    // list pages). Until the backend adds one, the panel shows its "could not be loaded" state.
    return throwError(
      () =>
        new AppError({
          kind: 'unavailable',
          code: 'DEPENDENCY_UNAVAILABLE',
          detail: `Workflow definition endpoint is not available yet (${key}).`,
        }),
    );
  }

  override currentStage(entityId: string): Observable<WorkflowStage> {
    return this.findTask(entityId).pipe(
      map((task) => (task ? toStage(task) : emptyStage(entityId))),
    );
  }

  override history(entityId: string): Observable<readonly WorkflowHistoryEntry[]> {
    // TODO: the port gives a document id; the API wants an instance id. It is taken from the
    // user's task. A document without a task falls back to its own id, which only works if the
    // backend accepts it. Ask for `GET /workflow/instances?documentId=` or a document → instance link.
    return this.findTask(entityId).pipe(
      switchMap((task) =>
        this.http.get<HistoryEntryDto[]>(
          `${this.baseUrl}/instances/${encodeURIComponent(task?.instanceId ?? entityId)}/history`,
        ),
      ),
      map((entries) =>
        entries.map((entry) => toHistoryEntry(entry, this.language.getActiveLang())),
      ),
    );
  }

  /**
   * TODO: the roadmap has no "progress" endpoint (every step with its state, including the
   * waiting and skipped ones). Until it exists, the decided steps are built from the history.
   */
  override progress(entityId: string): Observable<readonly WorkflowStepProgress[]> {
    return this.history(entityId).pipe(
      map((entries) =>
        entries.map((entry): WorkflowStepProgress => ({
          id: entry.id,
          name: entry.stage,
          state: entry.kind === 'reject' ? 'rejected' : 'approved',
          statusLabel: entry.actionLabel,
          actor: entry.actor,
          actedAt: entry.occurredAt,
          comment: entry.comment,
          parallel: false,
          tasks: [],
        })),
      ),
    );
  }

  // TODO: submit and cancel belong to each document module in the roadmap
  // (for example POST /requisitions/{id}/submit and /cancel). Route them there once a module
  // exists; a generic workflow endpoint is not planned.
  override submit(): Observable<void> {
    return throwError(() => new AppError({ kind: 'unavailable', code: 'DEPENDENCY_UNAVAILABLE' }));
  }

  override cancel(): Observable<void> {
    return throwError(() => new AppError({ kind: 'unavailable', code: 'DEPENDENCY_UNAVAILABLE' }));
  }

  /**
   * One call per document, since the endpoints decide one task at a time.
   * A refused document does not stop the others; it is reported as "not changed".
   */
  override decide(
    command: WorkflowDecisionCommand,
  ): Observable<readonly WorkflowDecisionOutcome[]> {
    const decision = command.actionId;
    if (!isTaskDecision(decision)) {
      return throwError(() => new AppError({ kind: 'business', code: 'INVALID_TRANSITION' }));
    }
    const tasks = this.myTasks();
    return forkJoin(
      command.entities.map((entity) =>
        tasks.pipe(
          map((list) => list.find((task) => task.documentId === entity.id)),
          switchMap((task) =>
            task
              ? this.http.post<unknown>(
                  `${this.baseUrl}/tasks/${encodeURIComponent(task.id)}/${decision}`,
                  { comment: command.comment } satisfies TaskDecisionRequestDto,
                  { context: this.decisionContext(command, entity) },
                )
              : throwError(() => new AppError({ kind: 'not-found', code: 'DOCUMENT_NOT_FOUND' })),
          ),
          map(() => outcome(entity, true)),
          catchError(() => of(outcome(entity, false))),
        ),
      ),
    );
  }

  private findTask(documentId: string): Observable<WorkflowTaskDto | undefined> {
    return this.myTasks().pipe(map((list) => list.find((task) => task.documentId === documentId)));
  }

  /**
   * TODO: loads every open task of the user to find one document. Fine for an inbox of normal
   * size; ask the backend for a filter (`tasks/my?documentId=`) if lists get long.
   */
  private myTasks(): Observable<readonly WorkflowTaskDto[]> {
    return this.http
      .get<MyTasksResponseDto>(`${this.baseUrl}/tasks/my`)
      .pipe(map(toTasks), shareReplay({ bufferSize: 1, refCount: true }));
  }

  /** Errors are shown per document in the result, so no toast for each one. */
  private decisionContext(
    command: WorkflowDecisionCommand,
    entity: WorkflowEntityRef,
  ): HttpContext {
    // One key per task: the same user action retried never applies twice.
    return withIdempotencyKey(
      `${command.requestId}:${entity.id}`,
      new HttpContext().set(HANDLE_ERROR_LOCALLY, true),
    );
  }
}

function outcome(entity: WorkflowEntityRef, changed: boolean): WorkflowDecisionOutcome {
  return { entityId: entity.id, code: entity.code, changed };
}
