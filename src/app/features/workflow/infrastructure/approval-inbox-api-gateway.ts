import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { WORKFLOW_API_URL } from '@core/config/workflow-api-url.token';
import { HANDLE_ERROR_LOCALLY, withIdempotencyKey } from '@core/http/http-context';
import { uuid } from '@shared/utils/uuid';
import { map, Observable } from 'rxjs';
import { ApprovalInboxGateway } from '../application/approval-inbox-gateway';
import { Assignee, PendingRequest, RequestDetailField } from '../domain/pending-request.model';
import { MyTasksResponseDto, TaskDecisionRequestDto, WorkflowTaskDto } from './workflow.dto';
import { toTasks } from './workflow.mapper';

/**
 * Pending requests on the procurement Workflow API.
 * Uses `GET /workflow/tasks/my` and `POST /workflow/tasks/{id}/approve | reject` from the roadmap.
 * TODO: details, assignees and reassign have no endpoint in the roadmap (delegation is ticket
 * P03-106); the routes below are placeholders to confirm with the backend.
 */
@Injectable()
export class ApprovalInboxApiGateway extends ApprovalInboxGateway {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(WORKFLOW_API_URL).replace(/\/+$/, '')}/workflow`;
  private readonly language = inject(TranslocoService);

  override pending(requestCode?: string): Observable<readonly PendingRequest[]> {
    return this.http
      .get<MyTasksResponseDto>(`${this.url}/tasks/my`, {
        params: requestCode ? { documentNumber: requestCode } : {},
      })
      .pipe(map((response) => toTasks(response).map((task) => this.toPending(task))));
  }

  override approve(request: PendingRequest, comment: string): Observable<void> {
    return this.decide(request, 'approve', comment);
  }

  override reject(request: PendingRequest, comment: string): Observable<void> {
    return this.decide(request, 'reject', comment);
  }

  override details(request: PendingRequest): Observable<readonly RequestDetailField[]> {
    // TODO: confirm the endpoint and shape of the request details.
    return this.http.get<RequestDetailField[]>(`${this.url}/tasks/${request.id}/details`);
  }

  override assignees(request: PendingRequest): Observable<readonly Assignee[]> {
    // TODO: confirm the endpoint that lists who can take over a task.
    return this.http.get<Assignee[]>(`${this.url}/tasks/${request.id}/assignees`);
  }

  override reassign(request: PendingRequest, assigneeId: string): Observable<void> {
    // TODO: confirm the delegation endpoint (roadmap ticket P03-106).
    return this.http.post<void>(
      `${this.url}/tasks/${request.id}/delegate`,
      { assigneeId },
      { context: withIdempotencyKey(uuid(), new HttpContext().set(HANDLE_ERROR_LOCALLY, true)) },
    );
  }

  private decide(request: PendingRequest, decision: string, comment: string): Observable<void> {
    return this.http.post<void>(
      `${this.url}/tasks/${request.id}/${decision}`,
      { comment } satisfies TaskDecisionRequestDto,
      { context: withIdempotencyKey(uuid()) },
    );
  }

  private toPending(task: WorkflowTaskDto): PendingRequest {
    const english = this.language.getActiveLang() === 'en';
    return {
      id: task.id,
      requestId: task.documentId,
      requestCode: task.documentNumber ?? task.documentId,
      requestTypeName: task.documentTypeName ?? '',
      requesterName: task.requesterName ?? '',
      unitId: task.unitId ?? null,
      unitName: task.unitName ?? null,
      stepName: (english ? task.stepNameEn : task.stepNameAr) ?? task.stepNameAr ?? '',
      stepStatusName: task.stepStatusName ?? '',
      createdAt: task.createdAtUtc ?? '',
      dueAt: task.dueAtUtc ?? null,
      canReassign: task.canDelegate ?? false,
      canReject: task.canReject ?? true,
    };
  }
}
