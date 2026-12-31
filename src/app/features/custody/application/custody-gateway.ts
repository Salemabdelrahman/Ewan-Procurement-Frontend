import { Observable } from 'rxjs';
import {
  AdvanceStep,
  CustodyOperations,
  Employee,
  NewAdvance,
  NewAsset,
  NewSettlement,
} from '../domain/custody.model';

export abstract class CustodyGateway {
  abstract operations(): Observable<CustodyOperations>;
  abstract employees(search: string): Observable<readonly Employee[]>;
  abstract createAdvance(input: NewAdvance): Observable<void>;
  abstract moveAdvance(id: string, step: AdvanceStep): Observable<void>;
  abstract settle(id: string, input: NewSettlement): Observable<void>;
  abstract registerAsset(input: NewAsset): Observable<void>;
  abstract transferAsset(id: string, custodianId: string): Observable<void>;
}
