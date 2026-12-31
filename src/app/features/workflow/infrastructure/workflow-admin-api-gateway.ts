import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { WORKFLOW_API_URL } from '@core/config/workflow-api-url.token';
import { HANDLE_ERROR_LOCALLY } from '@core/http/http-context';
import { map, Observable } from 'rxjs';
import { WorkflowAdminGateway } from '../application/workflow-admin-gateway';
import {
  ApproverRole,
  Definition,
  DefinitionInput,
  DefinitionSummary,
} from '../domain/workflow-admin.model';
import { DefinitionDto, DefinitionSummaryDto, RoleDto } from './workflow.dto';

const PUBLISHED = 2;
const MINIMUM_AMOUNT = 1;

@Injectable()
export class WorkflowAdminApiGateway extends WorkflowAdminGateway {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(WORKFLOW_API_URL).replace(/\/+$/, '')}/workflow`;
  private readonly local = { context: new HttpContext().set(HANDLE_ERROR_LOCALLY, true) };

  override canManage(): Observable<boolean> {
    return this.http
      .get<{ readonly canManage: boolean }>(`${this.url}/access`, this.local)
      .pipe(map((access) => access.canManage));
  }

  override definitions(): Observable<readonly DefinitionSummary[]> {
    return this.http.get<readonly DefinitionSummaryDto[]>(`${this.url}/definitions`).pipe(
      map((items) =>
        items.map((item) => ({
          id: item.id,
          documentType: item.documentType,
          name: item.name,
          versionCount: item.versionCount,
          effectiveVersion: item.effectiveVersionNumber,
        })),
      ),
    );
  }

  override definition(id: string): Observable<Definition> {
    return this.http.get<DefinitionDto>(`${this.url}/definitions/${id}`).pipe(map(toDefinition));
  }

  override documentTypes(): Observable<readonly string[]> {
    return this.http.get<readonly string[]>(`${this.url}/document-types`);
  }

  override roles(): Observable<readonly ApproverRole[]> {
    return this.http.get<readonly RoleDto[]>(`${this.url}/roles`).pipe(
      map((roles) =>
        roles.map((role) => ({
          name: role.name,
          approvers: role.approvers.map((person) => person.name),
        })),
      ),
    );
  }

  override save(input: DefinitionInput): Observable<void> {
    return this.http
      .post<unknown>(
        `${this.url}/definitions`,
        {
          documentType: input.documentType,
          name: input.name,
          publish: true,
          steps: input.steps.map((step) => ({
            order: step.order,
            name: step.name,
            approverRole: step.role,
            requiredApprovals: step.requiredApprovals,
            slaHours: step.slaHours,
            conditions:
              step.minimumAmount === null
                ? []
                : [{ type: MINIMUM_AMOUNT, value: String(step.minimumAmount) }],
          })),
        },
        this.local,
      )
      .pipe(map(() => undefined));
  }
}

function toDefinition(dto: DefinitionDto): Definition {
  const published = dto.versions
    .filter((version) => version.status === PUBLISHED)
    .sort((a, b) => b.versionNumber - a.versionNumber);
  const current = published.find((version) => !version.effectiveToUtc) ?? published[0];
  return {
    id: dto.id,
    documentType: dto.documentType,
    name: dto.name,
    steps: (current?.steps ?? []).map((step) => {
      const amount = step.conditions.find((condition) => condition.type === MINIMUM_AMOUNT);
      return {
        order: step.order,
        name: step.name,
        role: step.approverRole,
        requiredApprovals: step.requiredApprovals,
        slaHours: step.slaHours,
        minimumAmount: amount ? Number(amount.value) : null,
      };
    }),
  };
}
