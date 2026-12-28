import { Observable } from 'rxjs';
import { DashboardFigures } from '../domain/dashboard.model';

export abstract class DashboardGateway {
  abstract figures(): Observable<DashboardFigures>;
}
