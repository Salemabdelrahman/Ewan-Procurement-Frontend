import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_BASE_URL } from '@core/config/api-base-url.token';
import { HANDLE_ERROR_LOCALLY } from '@core/http/http-context';
import { PagedResult } from '@shared/models/paged-result';
import { map, Observable } from 'rxjs';
import { InventoryGateway } from '../application/inventory-gateway';
import {
  BalanceQuery,
  Beneficiary,
  InventorySummary,
  IssueInput,
  MANUAL_SOURCE,
  MovementQuery,
  MovementTypeId,
  OpeningBalanceInput,
  ReservationInput,
  StockBalance,
  StockConditionId,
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
import { toQueues } from './inventory-queues.mapper';
import {
  BalanceDto,
  IssueDto,
  MovementDto,
  OperationsDto,
  PageDto,
  ProductDto,
  ReservationDto,
  SummaryDto,
  WarehouseDto,
} from './inventory.dto';

const ACKNOWLEDGED = 2;

@Injectable()
export class InventoryApiGateway extends InventoryGateway {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL).replace(/\/+$/, '');
  private readonly url = `${this.base}/inventory`;
  private readonly local = { context: new HttpContext().set(HANDLE_ERROR_LOCALLY, true) };

  override canOpenBalances(): Observable<boolean> {
    return this.http
      .get<{ readonly canManage: boolean }>(`${this.url}/access`, this.local)
      .pipe(map((access) => access.canManage));
  }

  override summary(): Observable<InventorySummary> {
    return this.http.get<SummaryDto>(`${this.url}/summary`).pipe(
      map((dto) => ({
        stockedBalances: dto.stockedBalanceCount,
        stockedProducts: dto.stockedProductCount,
        expiredBalances: dto.expiredBalanceCount,
        activeReservations: dto.activeReservationCount,
        pendingAcknowledgements: dto.pendingAcknowledgementCount,
      })),
    );
  }

  override balances(query: BalanceQuery): Observable<PagedResult<StockBalance>> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('pageSize', query.pageSize)
      .set('availableOnly', query.availableOnly);
    if (query.search) {
      params = params.set('query', query.search);
    }
    if (query.warehouseId) {
      params = params.set('warehouseId', query.warehouseId);
    }
    return this.http
      .get<PageDto<BalanceDto>>(`${this.url}/balances`, { params })
      .pipe(map((page) => ({ ...page, items: page.items.map(toBalance) })));
  }

  override reservations(): Observable<readonly StockReservation[]> {
    return this.http
      .get<OperationsDto>(`${this.url}/operations`)
      .pipe(map((result) => result.reservations.map(toReservation)));
  }

  override issues(page: number, pageSize: number): Observable<PagedResult<StockIssue>> {
    const params = new HttpParams().set('page', page).set('pageSize', pageSize);
    return this.http
      .get<PageDto<IssueDto>>(`${this.url}/issues`, { params })
      .pipe(map((result) => ({ ...result, items: result.items.map(toIssue) })));
  }

  override movements(query: MovementQuery): Observable<PagedResult<StockMovement>> {
    return this.http
      .get<PageDto<MovementDto>>(`${this.url}/transactions`, { params: movementParams(query) })
      .pipe(map((page) => ({ ...page, items: page.items.map(toMovement) })));
  }

  override exportMovements(query: MovementQuery): Observable<Blob> {
    return this.http.get(`${this.url}/transactions/export`, {
      params: movementParams({ ...query, page: 1, pageSize: 200 }),
      responseType: 'blob',
    });
  }

  override warehouses(): Observable<readonly StockWarehouse[]> {
    return this.http.get<WarehouseDto[]>(`${this.base}/warehouses`).pipe(
      map((items) =>
        items
          .filter((item) => item.isActive)
          .map((item) => ({
            id: item.id,
            code: item.code,
            name: item.name,
            locations: item.locations
              .filter((location) => location.isActive)
              .map(({ id, code, name }) => ({ id, code, name })),
          })),
      ),
    );
  }

  override products(): Observable<readonly StockProduct[]> {
    return this.http.get<ProductDto[]>(`${this.url}/products`).pipe(
      map((items) =>
        items.map((item) => ({
          id: item.id,
          code: item.code,
          name: item.arabicName,
          unit: item.unitCode,
          decimals: item.unitDecimalPlaces,
          tracksExpiry: item.tracksExpiry,
          tracksSerials: item.tracksSerials,
        })),
      ),
    );
  }

  override beneficiaries(): Observable<readonly Beneficiary[]> {
    return this.http.get<Beneficiary[]>(`${this.url}/beneficiaries`);
  }

  override openBalance(input: OpeningBalanceInput): Observable<void> {
    const body = {
      warehouseId: input.warehouseId,
      locationId: input.locationId,
      productId: input.productId,
      lotNumber: input.lotNumber.trim() || null,
      expiresAtUtc: input.expiresOn ? `${input.expiresOn}T23:59:59Z` : null,
      condition: input.condition,
      openingQuantity: input.quantity,
      operationKey: input.operationKey,
    };
    return this.http.post<void>(`${this.url}/balances/opening`, body, this.local);
  }

  override reserve(input: ReservationInput): Observable<void> {
    const body = {
      productId: input.productId,
      warehouseId: input.warehouseId,
      locationId: null,
      quantity: input.quantity,
      operationKey: input.operationKey,
      sourceType: MANUAL_SOURCE,
      sourceLineId: input.sourceId,
      balanceId: input.balanceId,
    };
    return this.http.post<void>(`${this.url}/reservations`, body, this.local);
  }

  override release(
    reservationId: string,
    quantity: number,
    operationKey: string,
  ): Observable<void> {
    const url = `${this.url}/reservations/${reservationId}/release`;
    return this.http.post<void>(url, { quantity, operationKey }, this.local);
  }

  override issue(input: IssueInput): Observable<void> {
    const body = {
      warehouseId: input.warehouseId,
      beneficiaryId: input.beneficiaryId,
      operationKey: input.operationKey,
      lines: [{ reservationId: input.reservationId, quantity: input.quantity }],
    };
    return this.http.post<void>(`${this.url}/issues`, body, this.local);
  }

  override acknowledge(issueId: string, reference: string): Observable<void> {
    const url = `${this.url}/issues/${issueId}/acknowledge`;
    return this.http.post<void>(url, { reference }, this.local);
  }

  override queues(): Observable<InventoryQueues> {
    return this.http.get<OperationsDto>(`${this.url}/operations`).pipe(map(toQueues));
  }

  override createTransfer(input: TransferInput): Observable<void> {
    const body = {
      sourceWarehouseId: input.sourceWarehouseId,
      destinationWarehouseId: input.destinationWarehouseId,
      operationKey: input.operationKey,
      lines: input.lines.map((line) => ({
        sourceStockBalanceId: line.balanceId,
        destinationLocationId: input.destinationLocationId,
        quantity: line.quantity,
      })),
    };
    return this.http.post<void>(`${this.url}/transfers`, body, this.local);
  }

  override moveTransfer(
    transferId: string,
    action: TransferAction,
    operationKey: string,
  ): Observable<void> {
    const url = `${this.url}/transfers/${transferId}/${action}`;
    return this.http.post<void>(url, { operationKey }, this.local);
  }

  override requestAdjustment(input: AdjustmentInput): Observable<void> {
    const body = {
      stockBalanceId: input.balanceId,
      quantityDelta: input.delta,
      reasonCode: input.reasonCode,
      reason: input.reason.trim(),
      operationKey: input.operationKey,
    };
    return this.http.post<void>(`${this.url}/adjustments`, body, this.local);
  }

  override recordCount(input: CountInput): Observable<void> {
    const body = {
      stockBalanceId: input.balanceId,
      countedQuantity: input.counted,
      reason: input.reason.trim(),
      operationKey: input.operationKey,
    };
    return this.http.post<void>(`${this.url}/cycle-counts`, body, this.local);
  }

  override requestReturn(input: ReturnInput): Observable<void> {
    const body = {
      stockIssueLineId: input.issueLineId,
      quantity: input.quantity,
      reason: input.reason.trim(),
      operationKey: input.operationKey,
    };
    return this.http.post<void>(`${this.url}/returns`, body, this.local);
  }

  override approve(
    document: 'adjustments' | 'cycle-counts',
    id: string,
    operationKey: string,
  ): Observable<void> {
    const url = `${this.url}/${document}/${id}/approve`;
    return this.http.post<void>(url, { operationKey }, this.local);
  }

  override reject(document: ReviewedDocument, id: string): Observable<void> {
    return this.http.post<void>(`${this.url}/${document}/${id}/reject`, {}, this.local);
  }

  override inspectReturn(
    returnId: string,
    condition: InspectionCondition,
    operationKey: string,
  ): Observable<void> {
    const url = `${this.url}/returns/${returnId}/post`;
    return this.http.post<void>(url, { condition, operationKey }, this.local);
  }
}

function movementParams(query: MovementQuery): HttpParams {
  let params = new HttpParams().set('page', query.page).set('pageSize', query.pageSize);
  if (query.warehouseId) {
    params = params.set('warehouseId', query.warehouseId);
  }
  if (query.type) {
    params = params.set('type', query.type);
  }
  return params;
}

function asUtc(value: string): string {
  return /(Z|[+-]\d{2}:\d{2})$/.test(value) ? value : `${value}Z`;
}

function toBalance(dto: BalanceDto): StockBalance {
  return {
    id: dto.balanceId,
    warehouseId: dto.warehouseId,
    warehouseCode: dto.warehouseCode,
    warehouseName: dto.warehouseName,
    locationCode: dto.locationCode,
    productId: dto.productId,
    productCode: dto.productCode,
    productName: dto.productName,
    unit: dto.unitCode,
    lotNumber: dto.lotNumber,
    expiresOn: dto.expiresAtUtc?.slice(0, 10) ?? null,
    condition: dto.condition as StockConditionId,
    isExpired: dto.isExpired,
    onHand: dto.onHandQuantity,
    reserved: dto.reservedQuantity,
    blocked: dto.blockedQuantity,
    available: dto.availableQuantity,
  };
}

function toReservation(dto: ReservationDto): StockReservation {
  return {
    id: dto.reservationId,
    warehouseId: dto.warehouseId,
    warehouseCode: dto.warehouseCode,
    productCode: dto.productCode,
    productName: dto.productName,
    sourceType: dto.sourceType,
    beneficiaryId: dto.beneficiaryId || null,
    requested: dto.requestedQuantity,
    issued: dto.issuedQuantity,
    released: dto.releasedQuantity,
    remaining: dto.remainingQuantity,
    createdAt: asUtc(dto.createdAtUtc),
  };
}

function toIssue(dto: IssueDto): StockIssue {
  return {
    id: dto.issueId,
    warehouseCode: dto.warehouseCode,
    warehouseName: dto.warehouseName,
    beneficiaryName: dto.beneficiaryName,
    postedAt: asUtc(dto.postedAtUtc),
    acknowledged: dto.status === ACKNOWLEDGED,
    reference: dto.acknowledgementReference,
    canAcknowledge: dto.canAcknowledge,
    lines: dto.lines.map((line) => ({
      id: line.issueLineId,
      productCode: line.productCode,
      productName: line.productName,
      unit: line.unitCode,
      quantity: line.quantity,
    })),
  };
}

function toMovement(dto: MovementDto): StockMovement {
  return {
    id: dto.id,
    type: dto.type as MovementTypeId,
    warehouseCode: dto.warehouseCode,
    productCode: dto.productCode,
    productName: dto.productName,
    lotNumber: dto.lotNumber,
    onHandDelta: dto.onHandDelta,
    reservedDelta: dto.reservedDelta,
    blockedDelta: dto.blockedDelta,
    occurredAt: asUtc(dto.occurredAtUtc),
  };
}
