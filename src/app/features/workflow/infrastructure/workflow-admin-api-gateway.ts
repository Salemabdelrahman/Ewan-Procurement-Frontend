import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { WORKFLOW_API_URL } from '@core/config/workflow-api-url.token';
import { HANDLE_ERROR_LOCALLY } from '@core/http/http-context';
import { Observable } from 'rxjs';
import { WorkflowAdminGateway } from '../application/workflow-admin-gateway';
import {
  DefinitionInput,
  DefinitionStep,
  RequestType,
  SkipCondition,
  StepTemplate,
  UnitOption,
  WorkflowDefinitionSummary,
} from '../domain/workflow-admin.model';

/**
 * Workflow set-up on the procurement API (roadmap P03-101 versioned definitions, P03-112 policy
 * management). TODO: the roadmap names the features but not the endpoints or payloads; the routes
 * below follow `/api/v1/workflow/<resource>` and send the client models as they are. Confirm them
 * with the backend.
 */
@Injectable()
export class WorkflowAdminApiGateway extends WorkflowAdminGateway {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(WORKFLOW_API_URL).replace(/\/+$/, '')}/workflow`;
  private readonly local = { context: new HttpContext().set(HANDLE_ERROR_LOCALLY, true) };

  override definitions(): Observable<readonly WorkflowDefinitionSummary[]> {
    return this.http.get<WorkflowDefinitionSummary[]>(`${this.url}/definitions`);
  }

  override definitionSteps(definitionId: string): Observable<readonly DefinitionStep[]> {
    return this.http.get<DefinitionStep[]>(`${this.url}/definitions/${definitionId}/steps`);
  }

  override stepTemplates(): Observable<readonly StepTemplate[]> {
    return this.http.get<StepTemplate[]>(`${this.url}/step-templates`);
  }

  override skipConditions(): Observable<readonly SkipCondition[]> {
    return this.http.get<SkipCondition[]>(`${this.url}/skip-conditions`);
  }

  override requestTypes(): Observable<readonly RequestType[]> {
    return this.http.get<RequestType[]>(`${this.url}/document-types`);
  }

  override units(): Observable<readonly UnitOption[]> {
    // TODO: may come from the Organization module instead (GET /organization/...).
    return this.http.get<UnitOption[]>(`${this.url}/target-units`);
  }

  override createDefinition(input: DefinitionInput): Observable<WorkflowDefinitionSummary> {
    return this.http.post<WorkflowDefinitionSummary>(`${this.url}/definitions`, input, this.local);
  }

  override bindRequestType(definitionId: string, requestTypeId: string): Observable<void> {
    return this.http.post<void>(
      `${this.url}/definitions/${definitionId}/document-types`,
      { documentTypeId: requestTypeId },
      this.local,
    );
  }
}
