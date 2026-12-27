export interface WarehouseLocationDto {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly isActive: boolean;
  readonly stockedProductCount: number;
}

export interface WarehouseDto {
  readonly id: string;
  readonly branchId: string;
  readonly code: string;
  readonly name: string;
  readonly isActive: boolean;
  readonly locations: readonly WarehouseLocationDto[];
  readonly managerUserId: string | null;
  readonly managerName: string | null;
  readonly allowedProductTypes: readonly number[];
  readonly stockedProductCount: number;
}
