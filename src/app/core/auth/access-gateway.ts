import { Observable } from 'rxjs';

export abstract class AccessGateway {
  abstract denied(): Observable<readonly string[]>;
}
