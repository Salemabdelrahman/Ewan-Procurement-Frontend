import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_BASE_URL } from '@core/config/api-base-url.token';
import { HANDLE_ERROR_LOCALLY } from '@core/http/http-context';
import { forkJoin, map, Observable } from 'rxjs';
import { DashboardGateway } from '../application/dashboard-gateway';
import { DashboardFigures } from '../domain/dashboard.model';

type Summary = Omit<DashboardFigures, 'overduePurchaseOrders' | 'overdueApprovals'>;

@Injectable()
export class DashboardApiGateway extends DashboardGateway {
  private readonly http = inject(HttpClient);
  private readonly root = inject(API_BASE_URL).replace(/\/+$/, '');

  override figures(): Observable<DashboardFigures> {
    return forkJoin({
      summary: this.get<Summary>('dashboard'),
      orders: this.overdue('open-purchase-orders'),
      approvals: this.overdue('workflow-sla'),
    }).pipe(
      map(({ summary, orders, approvals }) => ({
        ...summary,
        overduePurchaseOrders: orders.totalCount,
        overdueApprovals: approvals.totalCount,
      })),
    );
  }

  private overdue(path: string): Observable<{ readonly totalCount: number }> {
    return this.get(path, new HttpParams({ fromObject: { overdueOnly: true, pageSize: 1 } }));
  }

  private get<T>(path: string, params?: HttpParams): Observable<T> {
    return this.http.get<T>(`${this.root}/reports/${path}`, {
      params,
      context: new HttpContext().set(HANDLE_ERROR_LOCALLY, true),
    });
  }
}
