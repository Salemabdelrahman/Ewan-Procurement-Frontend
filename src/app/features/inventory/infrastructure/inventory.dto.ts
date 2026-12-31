export interface PageDto<T> {
  readonly items: readonly T[];
  readonly page: number;
  readonly pageSize: number;
  readonly totalCount: number;
}

export interface SummaryDto {
  readonly stockedBalanceCount: number;
  readonly stockedProductCount: number;
  readonly expiredBalanceCount: number;
  readonly activeReservationCount: number;
  readonly pendingAcknowledgementCount: number;
}

export interface BalanceDto {
  readonly balanceId: string;
  readonly warehouseId: string;
  readonly warehouseCode: string;
  readonly warehouseName: string;
  readonly locationCode: string | null;
  readonly productId: string;
  readonly productCode: string;
  readonly productName: string;
  readonly unitCode: string;
  readonly lotNumber: string | null;
  readonly expiresAtUtc: string | null;
  readonly condition: number;
  readonly isExpired: boolean;
  readonly onHandQuantity: number;
  readonly reservedQuantity: number;
  readonly blockedQuantity: number;
  readonly availableQuantity: number;
}

export interface ReservationDto {
  readonly reservationId: string;
  readonly warehouseId: string;
  readonly warehouseCode: string;
  readonly productCode: string;
  readonly productName: string;
  readonly sourceType: string;
  readonly beneficiaryId: string;
  readonly requestedQuantity: number;
  readonly issuedQuantity: number;
  readonly releasedQuantity: number;
  readonly remainingQuantity: number;
  readonly createdAtUtc: string;
}

export interface StockItemDto {
  readonly warehouseName: string;
  readonly productId: string;
  readonly productCode: string;
  readonly productName: string;
  readonly unitCode: string;
  readonly lotNumber: string | null;
}

export interface TransferDto {
  readonly transferId: string;
  readonly sourceWarehouseName: string;
  readonly destinationWarehouseName: string;
  readonly status: number;
  readonly canDispatch: boolean;
  readonly canReceive: boolean;
  readonly canCancel: boolean;
  readonly lines: readonly {
    readonly productName: string;
    readonly unitCode: string;
    readonly lotNumber: string | null;
    readonly quantity: number;
  }[];
}

export interface AdjustmentDto extends StockItemDto {
  readonly adjustmentId: string;
  readonly currentQuantity: number;
  readonly quantityDelta: number;
  readonly reasonCode: string;
  readonly reason: string;
  readonly requestedByName: string;
  readonly canReview: boolean;
  readonly requestedAtUtc: string;
}

export interface CountDto extends StockItemDto {
  readonly stockCountId: string;
  readonly expectedQuantity: number;
  readonly currentQuantity: number;
  readonly countedQuantity: number;
  readonly varianceQuantity: number;
  readonly reason: string;
  readonly countedByName: string;
  readonly canReview: boolean;
  readonly countedAtUtc: string;
}

export interface ReturnDto extends StockItemDto {
  readonly stockReturnId: string;
  readonly quantity: number;
  readonly reason: string;
  readonly requestedByName: string;
  readonly canReview: boolean;
  readonly requestedAtUtc: string;
}

export interface ReturnableDto extends StockItemDto {
  readonly stockIssueLineId: string;
  readonly issuedQuantity: number;
  readonly returnedQuantity: number;
  readonly returnableQuantity: number;
  readonly acknowledgedAtUtc: string;
}

export interface OperationsDto {
  readonly reservations: readonly ReservationDto[];
  readonly transfers: readonly TransferDto[];
  readonly adjustments: readonly AdjustmentDto[];
  readonly counts: readonly CountDto[];
  readonly returns: readonly ReturnDto[];
  readonly returnableIssueLines: readonly ReturnableDto[];
}

export interface IssueDto {
  readonly issueId: string;
  readonly warehouseCode: string;
  readonly warehouseName: string;
  readonly beneficiaryName: string;
  readonly postedAtUtc: string;
  readonly status: number;
  readonly acknowledgementReference: string | null;
  readonly canAcknowledge: boolean;
  readonly lines: readonly {
    readonly issueLineId: string;
    readonly productCode: string;
    readonly productName: string;
    readonly unitCode: string;
    readonly quantity: number;
  }[];
}

export interface MovementDto {
  readonly id: string;
  readonly type: number;
  readonly warehouseCode: string;
  readonly productCode: string;
  readonly productName: string;
  readonly lotNumber: string | null;
  readonly onHandDelta: number;
  readonly reservedDelta: number;
  readonly blockedDelta: number;
  readonly occurredAtUtc: string;
}

export interface WarehouseDto {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly isActive: boolean;
  readonly locations: readonly {
    readonly id: string;
    readonly code: string;
    readonly name: string;
    readonly isActive: boolean;
  }[];
}

export interface ProductDto {
  readonly id: string;
  readonly code: string;
  readonly arabicName: string;
  readonly unitCode: string;
  readonly unitDecimalPlaces: number;
  readonly tracksExpiry: boolean;
  readonly tracksSerials: boolean;
}
