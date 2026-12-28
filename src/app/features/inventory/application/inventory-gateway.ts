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
}
