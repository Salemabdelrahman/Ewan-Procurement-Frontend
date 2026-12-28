export type StockConditionId = 1 | 2 | 3 | 4;

export type StockConditionKey = 'usable' | 'inspection' | 'damaged' | 'expired';

export const STOCK_CONDITIONS: readonly StockConditionId[] = [1, 2, 3, 4];

export const CONDITION_KEYS: Readonly<Record<StockConditionId, StockConditionKey>> = {
  1: 'usable',
  2: 'inspection',
  3: 'damaged',
  4: 'expired',
};

export type MovementTypeId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

export type MovementTypeKey =
  | 'opening'
  | 'receipt'
  | 'reserve'
  | 'release'
  | 'issue'
  | 'return'
  | 'block'
  | 'unblock'
  | 'adjustment'
  | 'transferOut'
  | 'transferIn';

export const MOVEMENT_KEYS: Readonly<Record<MovementTypeId, MovementTypeKey>> = {
  1: 'opening',
  2: 'receipt',
  3: 'reserve',
  4: 'release',
  5: 'issue',
  6: 'return',
  7: 'block',
  8: 'unblock',
  9: 'adjustment',
  10: 'transferOut',
  11: 'transferIn',
};

export const REQUISITION_SOURCE = 'RequisitionLine';

export const MANUAL_SOURCE = 'Manual';

export interface InventorySummary {
  readonly stockedBalances: number;
  readonly stockedProducts: number;
  readonly expiredBalances: number;
  readonly activeReservations: number;
  readonly pendingAcknowledgements: number;
}

export interface StockBalance {
  readonly id: string;
  readonly warehouseId: string;
  readonly warehouseCode: string;
  readonly warehouseName: string;
  readonly locationCode: string | null;
  readonly productId: string;
  readonly productCode: string;
  readonly productName: string;
  readonly unit: string;
  readonly lotNumber: string | null;
  readonly expiresOn: string | null;
  readonly condition: StockConditionId;
  readonly isExpired: boolean;
  readonly onHand: number;
  readonly reserved: number;
  readonly blocked: number;
  readonly available: number;
}

export interface BalanceQuery {
  readonly search: string;
  readonly warehouseId: string | null;
  readonly availableOnly: boolean;
  readonly page: number;
  readonly pageSize: number;
}

export interface StockReservation {
  readonly id: string;
  readonly warehouseId: string;
  readonly warehouseCode: string;
  readonly productCode: string;
  readonly productName: string;
  readonly sourceType: string;
  readonly beneficiaryId: string | null;
  readonly requested: number;
  readonly issued: number;
  readonly released: number;
  readonly remaining: number;
  readonly createdAt: string;
}

export interface StockIssueLine {
  readonly id: string;
  readonly productCode: string;
  readonly productName: string;
  readonly unit: string;
  readonly quantity: number;
}

export interface StockIssue {
  readonly id: string;
  readonly warehouseCode: string;
  readonly warehouseName: string;
  readonly beneficiaryName: string;
  readonly postedAt: string;
  readonly acknowledged: boolean;
  readonly reference: string | null;
  readonly canAcknowledge: boolean;
  readonly lines: readonly StockIssueLine[];
}

export interface StockMovement {
  readonly id: string;
  readonly type: MovementTypeId;
  readonly warehouseCode: string;
  readonly productCode: string;
  readonly productName: string;
  readonly lotNumber: string | null;
  readonly onHandDelta: number;
  readonly reservedDelta: number;
  readonly blockedDelta: number;
  readonly occurredAt: string;
}

export interface MovementQuery {
  readonly warehouseId: string | null;
  readonly type: MovementTypeId | null;
  readonly page: number;
  readonly pageSize: number;
}

export interface StockLocation {
  readonly id: string;
  readonly code: string;
  readonly name: string;
}

export interface StockWarehouse {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly locations: readonly StockLocation[];
}

export interface StockProduct {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly unit: string;
  readonly decimals: number;
  readonly tracksExpiry: boolean;
  readonly tracksSerials: boolean;
}

export interface Beneficiary {
  readonly id: string;
  readonly name: string;
  readonly userName: string;
}

export interface OpeningBalanceInput {
  readonly warehouseId: string;
  readonly locationId: string | null;
  readonly productId: string;
  readonly lotNumber: string;
  readonly expiresOn: string;
  readonly condition: StockConditionId;
  readonly quantity: number;
  readonly operationKey: string;
}

export interface ReservationInput {
  readonly productId: string;
  readonly warehouseId: string;
  readonly balanceId: string;
  readonly quantity: number;
  readonly operationKey: string;
  readonly sourceId: string;
}

export interface IssueInput {
  readonly warehouseId: string;
  readonly beneficiaryId: string;
  readonly reservationId: string;
  readonly quantity: number;
  readonly operationKey: string;
}
