export type RequisitionStatusId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type RequisitionStatusKey =
  | 'draft'
  | 'pending'
  | 'approved'
  | 'review'
  | 'inFulfillment'
  | 'partial'
  | 'fulfilled'
  | 'returned'
  | 'rejected'
  | 'cancelled';

export const STATUS_IDS: readonly RequisitionStatusId[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export const STATUS_KEYS: Readonly<Record<RequisitionStatusId, RequisitionStatusKey>> = {
  1: 'draft',
  2: 'pending',
  3: 'approved',
  4: 'review',
  5: 'inFulfillment',
  6: 'partial',
  7: 'fulfilled',
  8: 'returned',
  9: 'rejected',
  10: 'cancelled',
};

export type PriorityId = 1 | 2 | 3;

export const PRIORITIES: readonly PriorityId[] = [1, 2, 3];

export const PRIORITY_KEYS: Readonly<Record<PriorityId, 'normal' | 'urgent' | 'critical'>> = {
  1: 'normal',
  2: 'urgent',
  3: 'critical',
};

export interface RequisitionSummary {
  readonly id: string;
  readonly number: string;
  readonly requesterName: string;
  readonly beneficiaryName: string;
  readonly warehouseName: string;
  readonly priority: PriorityId;
  readonly status: RequisitionStatusId;
  readonly requestDateUtc: string;
  readonly purpose: string;
  readonly linesCount: number;
  readonly estimatedTotal: number;
  readonly isMine: boolean;
}

export interface RequisitionQuery {
  readonly mine: boolean;
  readonly status: RequisitionStatusId | null;
  readonly search: string;
  readonly page: number;
  readonly pageSize: number;
}

export interface RequisitionLine {
  readonly id: string;
  readonly productId: string;
  readonly productCode: string;
  readonly productDescription: string;
  readonly uomId: string;
  readonly uomName: string;
  readonly specifications: string;
  readonly estimatedUnitPrice: number | null;
  readonly requestedDeliveryDateUtc: string | null;
  readonly requestedQuantity: number;
  readonly reservedQuantity: number;
  readonly issuedQuantity: number;
  readonly acknowledgedQuantity: number;
  readonly demandedQuantity: number;
  readonly cancelledQuantity: number;
  readonly outstandingQuantity: number;
  readonly availableQuantity: number;
}

export interface RequisitionDetails {
  readonly id: string;
  readonly number: string;
  readonly departmentId: string;
  readonly departmentName: string;
  readonly requesterName: string;
  readonly beneficiaryId: string;
  readonly beneficiaryName: string;
  readonly warehouseId: string;
  readonly warehouseName: string;
  readonly priority: PriorityId;
  readonly purpose: string;
  readonly status: RequisitionStatusId;
  readonly revision: number;
  readonly requestDateUtc: string;
  readonly estimatedTotal: number;
  readonly canEdit: boolean;
  readonly canWithdraw: boolean;
  readonly canCancelRemainder: boolean;
  readonly canAllocate: boolean;
  readonly lines: readonly RequisitionLine[];
}

export interface RequisitionWarehouse {
  readonly id: string;
  readonly code: string;
  readonly name: string;
}

export interface RequisitionDepartment {
  readonly id: string;
  readonly name: string;
}

export interface RequisitionPerson {
  readonly id: string;
  readonly name: string;
  readonly userName: string;
}

export interface RequisitionProduct {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly uomId: string;
  readonly uomName: string;
  readonly available: number;
}

export interface RequisitionLookups {
  readonly warehouses: readonly RequisitionWarehouse[];
  readonly departments: readonly RequisitionDepartment[];
  readonly defaultDepartmentId: string | null;
  readonly currentUser: RequisitionPerson | null;
}

export interface RequisitionLineInput {
  readonly productId: string;
  readonly uomId: string;
  readonly quantity: number;
  readonly estimatedUnitPrice: number | null;
  readonly specifications: string;
  readonly requestedDeliveryDateUtc: string | null;
}

export interface RequisitionInput {
  readonly departmentId: string;
  readonly beneficiaryId: string;
  readonly warehouseId: string;
  readonly priority: PriorityId;
  readonly purpose: string;
  readonly lines: readonly RequisitionLineInput[];
}

export interface SavedRequisition {
  readonly id: string;
  readonly revision: number;
}

export interface AllocationResult {
  readonly reservedQuantity: number;
  readonly shortageQuantity: number;
}
