import { StockConditionId } from './inventory.model';

export type TransferStatusId = 1 | 2 | 3 | 4;

export type AdjustmentReason = 'DAMAGE' | 'LOSS' | 'FOUND' | 'CORRECTION' | 'EXPIRY';

export const ADJUSTMENT_REASONS: readonly AdjustmentReason[] = [
  'DAMAGE',
  'LOSS',
  'FOUND',
  'CORRECTION',
  'EXPIRY',
];

export type InspectionCondition = Exclude<StockConditionId, 4>;

export const INSPECTION_CONDITIONS: readonly InspectionCondition[] = [1, 2, 3];

export interface StockItemRef {
  readonly warehouseName: string;
  readonly productId: string;
  readonly productCode: string;
  readonly productName: string;
  readonly unit: string;
  readonly lotNumber: string | null;
}

export interface TransferLine {
  readonly productName: string;
  readonly unit: string;
  readonly lotNumber: string | null;
  readonly quantity: number;
}

export interface StockTransfer {
  readonly id: string;
  readonly sourceName: string;
  readonly destinationName: string;
  readonly status: TransferStatusId;
  readonly canDispatch: boolean;
  readonly canReceive: boolean;
  readonly canCancel: boolean;
  readonly lines: readonly TransferLine[];
}

export interface PendingAdjustment extends StockItemRef {
  readonly id: string;
  readonly current: number;
  readonly delta: number;
  readonly reasonCode: string;
  readonly reason: string;
  readonly requestedBy: string;
  readonly canReview: boolean;
  readonly requestedAt: string;
}

export interface PendingCount extends StockItemRef {
  readonly id: string;
  readonly expected: number;
  readonly current: number;
  readonly counted: number;
  readonly variance: number;
  readonly reason: string;
  readonly countedBy: string;
  readonly canReview: boolean;
  readonly countedAt: string;
}

export interface PendingReturn extends StockItemRef {
  readonly id: string;
  readonly quantity: number;
  readonly reason: string;
  readonly requestedBy: string;
  readonly canReview: boolean;
  readonly requestedAt: string;
}

export interface ReturnableLine extends StockItemRef {
  readonly issueLineId: string;
  readonly issued: number;
  readonly returned: number;
  readonly returnable: number;
  readonly acknowledgedAt: string;
}

export interface InventoryQueues {
  readonly transfers: readonly StockTransfer[];
  readonly adjustments: readonly PendingAdjustment[];
  readonly counts: readonly PendingCount[];
  readonly returns: readonly PendingReturn[];
  readonly returnable: readonly ReturnableLine[];
}

export interface TransferInput {
  readonly sourceWarehouseId: string;
  readonly destinationWarehouseId: string;
  readonly destinationLocationId: string | null;
  readonly lines: readonly { readonly balanceId: string; readonly quantity: number }[];
  readonly operationKey: string;
}

export interface AdjustmentInput {
  readonly balanceId: string;
  readonly delta: number;
  readonly reasonCode: AdjustmentReason;
  readonly reason: string;
  readonly operationKey: string;
}

export interface CountInput {
  readonly balanceId: string;
  readonly counted: number;
  readonly reason: string;
  readonly operationKey: string;
}

export interface ReturnInput {
  readonly issueLineId: string;
  readonly quantity: number;
  readonly reason: string;
  readonly operationKey: string;
}

export type TransferAction = 'dispatch' | 'receive' | 'cancel';

export type ReviewedDocument = 'adjustments' | 'cycle-counts' | 'returns';
