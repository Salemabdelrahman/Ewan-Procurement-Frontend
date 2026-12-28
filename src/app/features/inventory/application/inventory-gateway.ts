import { PagedResult } from '@shared/models/paged-result';
import { Observable } from 'rxjs';
import {
  BalanceQuery,
  Beneficiary,
  InventorySummary,
  IssueInput,
  MovementQuery,
  OpeningBalanceInput,
  ReservationInput,
  StockBalance,
  StockIssue,
  StockMovement,
  StockProduct,
  StockReservation,
  StockWarehouse,
} from '../domain/inventory.model';
import {
  AdjustmentInput,
  CountInput,
  InspectionCondition,
  InventoryQueues,
  ReturnInput,
  ReviewedDocument,
  TransferAction,
  TransferInput,
} from '../domain/inventory-operations.model';

export abstract class InventoryGateway {
  abstract canOpenBalances(): Observable<boolean>;
  abstract summary(): Observable<InventorySummary>;
  abstract balances(query: BalanceQuery): Observable<PagedResult<StockBalance>>;
  abstract reservations(): Observable<readonly StockReservation[]>;
  abstract issues(page: number, pageSize: number): Observable<PagedResult<StockIssue>>;
  abstract movements(query: MovementQuery): Observable<PagedResult<StockMovement>>;
  abstract exportMovements(query: MovementQuery): Observable<Blob>;
  abstract warehouses(): Observable<readonly StockWarehouse[]>;
  abstract products(): Observable<readonly StockProduct[]>;
  abstract beneficiaries(): Observable<readonly Beneficiary[]>;
  abstract openBalance(input: OpeningBalanceInput): Observable<void>;
  abstract reserve(input: ReservationInput): Observable<void>;
  abstract release(reservationId: string, quantity: number, operationKey: string): Observable<void>;
  abstract issue(input: IssueInput): Observable<void>;
  abstract acknowledge(issueId: string, reference: string): Observable<void>;
  abstract queues(): Observable<InventoryQueues>;
  abstract createTransfer(input: TransferInput): Observable<void>;
  abstract moveTransfer(
    transferId: string,
    action: TransferAction,
    operationKey: string,
  ): Observable<void>;
  abstract requestAdjustment(input: AdjustmentInput): Observable<void>;
  abstract recordCount(input: CountInput): Observable<void>;
  abstract requestReturn(input: ReturnInput): Observable<void>;
  abstract approve(
    document: 'adjustments' | 'cycle-counts',
    id: string,
    operationKey: string,
  ): Observable<void>;
  abstract reject(document: ReviewedDocument, id: string): Observable<void>;
  abstract inspectReturn(
    returnId: string,
    condition: InspectionCondition,
    operationKey: string,
  ): Observable<void>;
}
