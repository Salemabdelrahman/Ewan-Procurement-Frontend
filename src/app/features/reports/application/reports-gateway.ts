import { Observable } from 'rxjs';
import { ReportFilters, ReportPage } from '../domain/reports.model';

export abstract class ReportsGateway {
  abstract page(path: string, filters: ReportFilters): Observable<ReportPage>;
  abstract exportCsv(path: string, filters: ReportFilters): Observable<Blob>;
}
