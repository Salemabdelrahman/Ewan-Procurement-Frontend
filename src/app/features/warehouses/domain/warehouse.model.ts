export type ProductTypeId = 1 | 3 | 5;
export type ProductTypeKey = 'stockItem' | 'fixedAsset' | 'projectItem';

export const STORABLE_TYPES: readonly ProductTypeId[] = [1, 3, 5];
export const PRODUCT_TYPE_KEYS: Readonly<Record<ProductTypeId, ProductTypeKey>> = {
  1: 'stockItem',
  3: 'fixedAsset',
  5: 'projectItem',
};

export interface WarehouseLocation {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly isActive: boolean;
  readonly stockedProducts: number;
}

export interface Warehouse {
  readonly id: string;
  readonly branchId: string;
  readonly code: string;
  readonly name: string;
  readonly isActive: boolean;
  readonly managerId: string | null;
  readonly managerName: string | null;
  readonly productTypes: readonly ProductTypeId[];
  readonly stockedProducts: number;
  readonly locations: readonly WarehouseLocation[];
}

export interface Manager {
  readonly id: string;
  readonly name: string;
  readonly userName: string;
}

export interface LocationInput {
  readonly code: string;
  readonly name: string;
}

export interface WarehouseDetailsInput {
  readonly name: string;
  readonly managerId: string | null;
  readonly productTypes: readonly ProductTypeId[];
}

export interface NewWarehouseInput extends WarehouseDetailsInput {
  readonly code: string;
  readonly locations: readonly LocationInput[];
}
