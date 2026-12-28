import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { WORKFLOW_API_URL } from '@core/config/workflow-api-url.token';
import { AppError } from '@core/errors/app-error';
import { HANDLE_ERROR_LOCALLY } from '@core/http/http-context';
import { TranslocoService } from '@jsverse/transloco';
import { WorkflowGateway } from '@shared/business/workflow/workflow-gateway';
import {
  WorkflowAction,
  WorkflowDecision,
  WorkflowDecisionCommand,
  WorkflowDecisionOutcome,
  WorkflowDefinition,
  WorkflowEntityRef,
  WorkflowHistoryEntry,
  WorkflowStage,
} from '@shared/business/workflow/workflow.model';
import { WorkflowStepProgress } from '@shared/business/workflow/workflow-progress.model';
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
import { ProgressDto, TaskDto } from './workflow.dto';
import { toHistory, toSteps } from './workflow.mapper';

const DECISIONS: readonly {
  readonly id: WorkflowDecision;
  readonly nameAr: string;
  readonly nameEn: string;
}[] = [
  { id: 'approve', nameAr: 'اعتماد', nameEn: 'Approve' },
  { id: 'return', nameAr: 'إرجاع للتعديل', nameEn: 'Return for correction' },
  { id: 'reject', nameAr: 'رفض', nameEn: 'Reject' },
];

@Injectable()
export class WorkflowApiGateway extends WorkflowGateway {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(WORKFLOW_API_URL).replace(/\/+$/, '')}/workflow`;
  private readonly language = inject(TranslocoService);
  private readonly local = { context: new HttpContext().set(HANDLE_ERROR_LOCALLY, true) };

  override definition(): Observable<WorkflowDefinition> {
    return unavailable();
  }

  override currentStage(entityId: string): Observable<WorkflowStage> {
    return this.myTasks().pipe(
      map((tasks) =>
        toStage(
          entityId,
          tasks.find((task) => task.documentId === entityId),
        ),
      ),
    );
  }

  override history(entityId: string): Observable<readonly WorkflowHistoryEntry[]> {
    return this.document(entityId).pipe(
      map((dto) => (dto ? toHistory(dto, this.language.getActiveLang()) : [])),
    );
  }

  override progress(entityId: string): Observable<readonly WorkflowStepProgress[]> {
    return this.document(entityId).pipe(
      map((dto) => (dto ? toSteps(dto, this.language.getActiveLang()) : [])),
    );
  }

  override submit(): Observable<void> {
    return unavailable();
  }

  override cancel(): Observable<void> {
    return unavailable();
  }

  override decide(
    command: WorkflowDecisionCommand,
  ): Observable<readonly WorkflowDecisionOutcome[]> {
    const tasks = this.myTasks();
    return forkJoin(
      command.entities.map((entity) =>
        tasks.pipe(
          map((list) => list.find((task) => task.documentId === entity.id)),
          switchMap((task) =>
            task
              ? this.http.post<unknown>(
                  `${this.url}/tasks/${task.taskId}/${command.actionId}`,
                  { documentVersion: task.documentVersion, comment: command.comment || null },
                  this.local,
                )
              : throwError(() => new AppError({ kind: 'not-found', code: 'DOCUMENT_NOT_FOUND' })),
          ),
          map(() => outcome(entity, true)),
          catchError(() => of(outcome(entity, false))),
        ),
      ),
    );
  }

  private document(entityId: string): Observable<ProgressDto | null> {
    return this.http
      .get<ProgressDto>(`${this.url}/documents/${encodeURIComponent(entityId)}`, this.local)
      .pipe(
        catchError((error: unknown) =>
          (error as { status?: number }).status === 404 ||
          (error as { kind?: string }).kind === 'not-found'
            ? of(null)
            : throwError(() => error),
        ),
      );
  }

  private myTasks(): Observable<readonly TaskDto[]> {
    return this.http
      .get<readonly TaskDto[]>(`${this.url}/tasks/my`)
      .pipe(shareReplay({ bufferSize: 1, refCount: true }));
  }
}

function unavailable(): Observable<never> {
  return throwError(() => new AppError({ kind: 'unavailable', code: 'DEPENDENCY_UNAVAILABLE' }));
}

function toStage(entityId: string, task: TaskDto | undefined): WorkflowStage {
  const stageId = task?.taskId ?? entityId;
  return {
    id: stageId,
    definitionId: task?.instanceId ?? entityId,
    nameAr: task?.stepName ?? '',
    nameEn: task?.stepName ?? '',
    statusId: null,
    workflowStatusId: null,
    actions: task
      ? DECISIONS.map((decision): WorkflowAction => ({
          ...decision,
          kind: decision.id,
          stageId,
          commentRequired: decision.id !== 'approve',
        }))
      : [],
  };
}

function outcome(entity: WorkflowEntityRef, changed: boolean): WorkflowDecisionOutcome {
  return { entityId: entity.id, code: entity.code, changed };
}
