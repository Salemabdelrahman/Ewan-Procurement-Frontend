import { PagedResult } from '@shared/models/paged-result';
import { Observable } from 'rxjs';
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

export abstract class RequisitionGateway {
  abstract list(query: RequisitionQuery): Observable<PagedResult<RequisitionSummary>>;
  abstract get(id: string): Observable<RequisitionDetails>;
  abstract lookups(): Observable<RequisitionLookups>;
  abstract products(
    warehouseId: string | null,
    search: string,
  ): Observable<readonly RequisitionProduct[]>;
  abstract beneficiaries(search: string): Observable<readonly RequisitionPerson[]>;
  abstract create(input: RequisitionInput): Observable<SavedRequisition>;
  abstract update(
    id: string,
    revision: number,
    input: RequisitionInput,
  ): Observable<SavedRequisition>;
  abstract submit(id: string, revision: number): Observable<void>;
  abstract allocate(id: string, operationKey: string): Observable<AllocationResult>;
  abstract cancel(id: string, operationKey: string): Observable<void>;
}
