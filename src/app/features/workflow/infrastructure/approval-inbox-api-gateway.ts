import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { WORKFLOW_API_URL } from '@core/config/workflow-api-url.token';
import { HANDLE_ERROR_LOCALLY } from '@core/http/http-context';
import { TranslocoService } from '@jsverse/transloco';
import { map, Observable } from 'rxjs';
import { ApprovalInboxGateway } from '../application/approval-inbox-gateway';
import {
  Delegation,
  DelegationInput,
  PendingRequest,
  Person,
  RequestDecision,
  RequestDetails,
} from '../domain/pending-request.model';
import { DelegationDto, PersonDto, TaskDetailsDto, TaskDto } from './workflow.dto';
import { asUtc, toHistory, toPendingRequest, toSteps } from './workflow.mapper';

@Injectable()
export class ApprovalInboxApiGateway extends ApprovalInboxGateway {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(WORKFLOW_API_URL).replace(/\/+$/, '')}/workflow`;
  private readonly language = inject(TranslocoService);
  private readonly local = { context: new HttpContext().set(HANDLE_ERROR_LOCALLY, true) };

  override pending(): Observable<readonly PendingRequest[]> {
    return this.http
      .get<readonly TaskDto[]>(`${this.url}/tasks/my`)
      .pipe(map((tasks) => tasks.map(toPendingRequest)));
  }

  override decide(
    request: PendingRequest,
    decision: RequestDecision,
    comment: string,
  ): Observable<void> {
    return this.http.post<void>(
      `${this.url}/tasks/${request.id}/${decision}`,
      { documentVersion: request.documentVersion, comment: comment || null },
      this.local,
    );
  }

  override details(request: PendingRequest): Observable<RequestDetails> {
    return this.http
      .get<TaskDetailsDto>(`${this.url}/tasks/${request.id}`, this.local)
      .pipe(map((dto) => this.toDetails(dto)));
  }

  override assignees(request: PendingRequest): Observable<readonly Person[]> {
    return this.http.get<readonly PersonDto[]>(
      `${this.url}/tasks/${request.id}/assignees`,
      this.local,
    );
  }

  override reassign(request: PendingRequest, assigneeId: string, reason: string): Observable<void> {
    return this.http.post<void>(
      `${this.url}/tasks/${request.id}/reassign`,
      { newAssigneeId: assigneeId, documentVersion: request.documentVersion, reason },
      this.local,
    );
  }

  override delegations(): Observable<readonly Delegation[]> {
    return this.http.get<readonly DelegationDto[]>(`${this.url}/delegations/my`, this.local).pipe(
      map((items) =>
        items.map((item) => ({
          id: item.id,
          delegatorName: item.delegatorName,
          delegateName: item.delegateName,
          from: asUtc(item.effectiveFromUtc),
          to: asUtc(item.effectiveToUtc),
          mine: item.mine,
        })),
      ),
    );
  }

  override people(): Observable<readonly Person[]> {
    return this.http.get<readonly PersonDto[]>(`${this.url}/users`, this.local);
  }

  override delegate(input: DelegationInput): Observable<void> {
    return this.http.post<void>(
      `${this.url}/delegations`,
      {
        delegateId: input.delegateId,
        effectiveFromUtc: input.from,
        effectiveToUtc: input.to,
      },
      this.local,
    );
  }

  override revokeDelegation(id: string): Observable<void> {
    return this.http.post<void>(`${this.url}/delegations/${id}/revoke`, {}, this.local);
  }

  private toDetails(dto: TaskDetailsDto): RequestDetails {
    const language = this.language.getActiveLang();
    const english = language === 'en';
    return {
      purpose: dto.document.purpose,
      warehouseName: dto.document.warehouseName,
      supplierName: dto.document.supplierName,
      currencyCode: dto.document.currencyCode,
      amount: dto.document.amount,
      lines: dto.document.lines.map((line) => ({
        productCode: line.productCode,
        productName: english ? line.productNameEn : line.productNameAr,
        unitName: english ? line.unitNameEn : line.unitNameAr,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
      })),
      steps: toSteps(dto.progress, language),
      history: toHistory(dto.progress, language),
    };
  }
}
