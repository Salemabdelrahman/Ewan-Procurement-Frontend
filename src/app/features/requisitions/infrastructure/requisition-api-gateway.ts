import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_BASE_URL } from '@core/config/api-base-url.token';
import { HANDLE_ERROR_LOCALLY } from '@core/http/http-context';
import { PagedResult } from '@shared/models/paged-result';
import { map, Observable } from 'rxjs';
import { RequisitionGateway } from '../application/requisition-gateway';
import {
  AllocationResult,
  RequisitionDetails,
  RequisitionInput,
  RequisitionLookups,
  RequisitionPerson,
  RequisitionProduct,
  RequisitionQuery,
  RequisitionSummary,
  SavedRequisition,
} from '../domain/requisition.model';

interface PageDto<T> {
  readonly items: readonly T[];
  readonly page: number;
  readonly pageSize: number;
  readonly totalCount: number;
}

@Injectable()
export class RequisitionApiGateway extends RequisitionGateway {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL).replace(/\/+$/, '')}/requisitions`;
  private readonly local = { context: new HttpContext().set(HANDLE_ERROR_LOCALLY, true) };

  override list(query: RequisitionQuery): Observable<PagedResult<RequisitionSummary>> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('pageSize', query.pageSize)
      .set('mine', query.mine);
    if (query.status) {
      params = params.set('status', query.status);
    }
    if (query.search) {
      params = params.set('search', query.search);
    }
    return this.http
      .get<PageDto<RequisitionSummary>>(this.url, { params })
      .pipe(
        map(({ items, page, pageSize, totalCount }) => ({ items, page, pageSize, totalCount })),
      );
  }

  override get(id: string): Observable<RequisitionDetails> {
    return this.http.get<RequisitionDetails>(this.item(id));
  }

  override lookups(): Observable<RequisitionLookups> {
    return this.http.get<RequisitionLookups>(`${this.url}/lookups`);
  }

  override products(
    warehouseId: string | null,
    search: string,
  ): Observable<readonly RequisitionProduct[]> {
    let params = new HttpParams();
    if (warehouseId) {
      params = params.set('warehouseId', warehouseId);
    }
    if (search) {
      params = params.set('search', search);
    }
    return this.http.get<readonly RequisitionProduct[]>(`${this.url}/products`, { params });
  }

  override beneficiaries(search: string): Observable<readonly RequisitionPerson[]> {
    const params = search ? new HttpParams().set('search', search) : new HttpParams();
    return this.http.get<readonly RequisitionPerson[]>(`${this.url}/beneficiaries`, { params });
  }

  override create(input: RequisitionInput): Observable<SavedRequisition> {
    return this.http.post<SavedRequisition>(this.url, input, this.local);
  }

  override update(
    id: string,
    revision: number,
    input: RequisitionInput,
  ): Observable<SavedRequisition> {
    return this.http.put<SavedRequisition>(this.item(id), { ...input, revision }, this.local);
  }

  override submit(id: string, revision: number): Observable<void> {
    return this.http.post<void>(`${this.item(id)}/submit`, { revision }, this.local);
  }

  override allocate(id: string, operationKey: string): Observable<AllocationResult> {
    return this.http.post<AllocationResult>(
      `${this.item(id)}/allocate`,
      { operationKey },
      this.local,
    );
  }

  override cancel(id: string, operationKey: string): Observable<void> {
    return this.http.post<void>(`${this.item(id)}/cancel`, { operationKey }, this.local);
  }

  private item(id: string): string {
    return `${this.url}/${encodeURIComponent(id)}`;
  }
}
