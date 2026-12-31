import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_BASE_URL } from '@core/config/api-base-url.token';
import { Observable } from 'rxjs';
import { ReportsGateway } from '../application/reports-gateway';
import { ReportFilters, ReportPage } from '../domain/reports.model';

@Injectable()
export class ReportsApiGateway extends ReportsGateway {
  private readonly http = inject(HttpClient);
  private readonly root = inject(API_BASE_URL).replace(/\/+$/, '');

  override page(path: string, filters: ReportFilters): Observable<ReportPage> {
    return this.http.get<ReportPage>(`${this.root}/reports/${path}`, {
      params: new HttpParams({ fromObject: filters }),
    });
  }

  override exportCsv(path: string, filters: ReportFilters): Observable<Blob> {
    return this.http.get(`${this.root}/reports/${path}/export`, {
      params: new HttpParams({ fromObject: filters }),
      responseType: 'blob',
    });
  }
}
