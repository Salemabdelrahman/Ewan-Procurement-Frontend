import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_BASE_URL } from '@core/config/api-base-url.token';
import { HANDLE_ERROR_LOCALLY } from '@core/http/http-context';
import { map, Observable } from 'rxjs';
import { CustodyGateway } from '../application/custody-gateway';
import {
  AdvanceStep,
  CustodyOperations,
  Employee,
  NewAdvance,
  NewAsset,
  NewSettlement,
} from '../domain/custody.model';

@Injectable()
export class CustodyApiGateway extends CustodyGateway {
  private readonly http = inject(HttpClient);
  private readonly root = inject(API_BASE_URL).replace(/\/+$/, '');
  private readonly local = { context: new HttpContext().set(HANDLE_ERROR_LOCALLY, true) };

  override operations(): Observable<CustodyOperations> {
    return this.http.get<CustodyOperations>(`${this.root}/employee-advances/operations`);
  }

  override employees(search: string): Observable<readonly Employee[]> {
    const params = search ? new HttpParams().set('search', search) : new HttpParams();
    return this.http.get<readonly Employee[]>(`${this.root}/employee-advances/employees`, {
      params,
    });
  }

  override createAdvance(input: NewAdvance): Observable<void> {
    return this.send(`${this.root}/employee-advances`, input);
  }

  override moveAdvance(id: string, step: AdvanceStep): Observable<void> {
    return this.send(`${this.url('employee-advances', id)}/${step}`, null);
  }

  override settle(id: string, input: NewSettlement): Observable<void> {
    return this.send(`${this.url('employee-advances', id)}/settlements`, input);
  }

  override registerAsset(input: NewAsset): Observable<void> {
    return this.send(`${this.root}/fixed-assets`, input);
  }

  override transferAsset(id: string, custodianId: string): Observable<void> {
    return this.send(`${this.url('fixed-assets', id)}/transfer`, { custodianId });
  }

  private url(resource: string, id: string): string {
    return `${this.root}/${resource}/${encodeURIComponent(id)}`;
  }

  private send(url: string, body: unknown): Observable<void> {
    return this.http.post(url, body, this.local).pipe(map(() => undefined));
  }
}
