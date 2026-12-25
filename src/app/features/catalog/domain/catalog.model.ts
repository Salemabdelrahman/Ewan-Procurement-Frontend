export type ProductType = 1 | 2 | 3 | 4 | 5;

export type CatalogStatus = 1 | 2 | 3 | 4;

/** The statuses a user may set by hand. Pending and rejected come from the creation process. */
export type SettableStatus = 2 | 3;

export type ProductTypeKey =
  'stockItem' | 'directExpense' | 'fixedAsset' | 'service' | 'projectItem';
export type CatalogStatusKey = 'pending' | 'active' | 'inactive' | 'rejected';

export const PRODUCT_TYPES: readonly ProductType[] = [1, 2, 3, 4, 5];
export const CATALOG_STATUSES: readonly CatalogStatus[] = [1, 2, 3, 4];

/** Translation key suffix of each type (`catalog.types.<key>`). */
export const PRODUCT_TYPE_KEYS: Readonly<Record<ProductType, ProductTypeKey>> = {
  1: 'stockItem',
  2: 'directExpense',
  3: 'fixedAsset',
  4: 'service',
  5: 'projectItem',
};

/** Translation key suffix of each status (`catalog.status.<key>`). */
export const CATALOG_STATUS_KEYS: Readonly<Record<CatalogStatus, CatalogStatusKey>> = {
  1: 'pending',
  2: 'active',
  3: 'inactive',
  4: 'rejected',
};

export interface UnitOfMeasure {
  readonly id: string;
  readonly code: string;
  readonly nameAr: string;
  readonly nameEn: string;
  /** Digits allowed after the decimal point for quantities in this unit. */
  readonly decimalPlaces: number;
}

export interface Product {
  readonly id: string;
  readonly code: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly type: ProductType;
  readonly baseUomId: string;
  readonly status: CatalogStatus;
  readonly tracksExpiry: boolean;
  readonly tracksSerials: boolean;
  readonly categoryId: string | null;
  readonly description: string | null;
  /** Other names people search for. */
  readonly aliases: readonly string[];
  /** Places that may hold the product. Empty means any place. */
  readonly allowedLocationIds: readonly string[];
}

/** Search sent to the server. `page` is 1-based. */
export interface ProductQuery {
  readonly search: string;
  readonly status: CatalogStatus | null;
  /** Includes its sub-categories. */
  readonly categoryId: string | null;
  readonly page: number;
  readonly pageSize: number;
}

/** What may change after the product is created. */
export interface ProductDetailsInput {
  readonly nameAr: string;
  readonly nameEn: string;
  readonly categoryId: string | null;
  readonly description: string | null;
  readonly aliases: readonly string[];
}

/** Code, type and base unit are chosen once. */
export interface ProductInput extends ProductDetailsInput {
  readonly code: string;
  readonly type: ProductType;
  readonly baseUomId: string;
}

export interface UnitInput {
  readonly code: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly decimalPlaces: number;
}

export function localName(item: { nameAr: string; nameEn: string }, language: string): string {
  return language === 'en' ? item.nameEn || item.nameAr : item.nameAr || item.nameEn;
}

/** Backend `ApprovalStatus` of a product request. */
export type RequestStatus = 1 | 2 | 3;
export type RequestStatusKey = 'pending' | 'approved' | 'rejected';

export const REQUEST_STATUSES: readonly RequestStatus[] = [1, 2, 3];
/** Translation key suffix of each request status (`catalog.requests.status.<key>`). */
export const REQUEST_STATUS_KEYS: Readonly<Record<RequestStatus, RequestStatusKey>> = {
  1: 'pending',
  2: 'approved',
  3: 'rejected',
};

/** Backend `AccountMappingPurpose`: what the account is used for. */
export type AccountPurpose = 1 | 2 | 3 | 4 | 5;
export type AccountPurposeKey = 'inventory' | 'expense' | 'asset' | 'grni' | 'projectCost';

export const ACCOUNT_PURPOSES: readonly AccountPurpose[] = [1, 2, 3, 4, 5];
/** Translation key suffix of each purpose (`catalog.accounts.purposes.<key>`). */
export const ACCOUNT_PURPOSE_KEYS: Readonly<Record<AccountPurpose, AccountPurposeKey>> = {
  1: 'inventory',
  2: 'expense',
  3: 'asset',
  4: 'grni',
  5: 'projectCost',
};

/** Another unit of the product: one of it equals `unitsInBase` base units. */
export interface UnitConversion {
  readonly unitId: string;
  readonly code: string;
  readonly unitsInBase: number;
}

/** Stock limits of the product in one warehouse. */
export interface WarehouseLimit {
  readonly warehouseId: string;
  readonly warehouseCode: string;
  readonly minimum: number;
  readonly reorderPoint: number;
  readonly maximum: number;
}

export interface ProductConfiguration {
  readonly conversions: readonly UnitConversion[];
  readonly limits: readonly WarehouseLimit[];
}

export interface StorageLocation {
  readonly id: string;
  readonly code: string;
  readonly name: string;
}

export interface Warehouse {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  /** Active places inside the warehouse. */
  readonly locations: readonly StorageLocation[];
}

export interface AccountMapping {
  readonly id: string;
  readonly purpose: AccountPurpose;
  readonly accountCode: string;
  readonly costCenter: string | null;
  readonly effectiveFrom: string;
}

/** An employee asks for a product that is not in the list. */
export interface ProductRequest {
  readonly id: string;
  readonly name: string;
  readonly unitId: string;
  readonly reason: string;
  /** User number; the server does not send the name. */
  readonly requestedBy: string;
  readonly requestedAt: string;
  readonly status: RequestStatus;
  readonly specifications: string | null;
  readonly categoryId: string | null;
  readonly rejectionReason: string | null;
}

export interface UnitConversionInput {
  readonly unitId: string;
  readonly unitsInBase: number;
}

export interface WarehouseLimitInput {
  readonly warehouseId: string;
  readonly minimum: number;
  readonly reorderPoint: number;
  readonly maximum: number;
}

export interface AccountMappingInput {
  readonly purpose: AccountPurpose;
  readonly accountCode: string;
  readonly costCenter: string | null;
}

export interface ProductRequestInput {
  readonly name: string;
  readonly unitId: string;
  readonly reason: string;
  readonly specifications: string | null;
  readonly categoryId: string | null;
}

/** Services and direct expenses never enter a warehouse, so they have no stock limits. */
export function isStocked(type: ProductType): boolean {
  return type !== 2 && type !== 4;
}

/** A branch of the category tree. `parentId` is null for a main category. */
export interface Category {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly parentId: string | null;
  readonly isActive: boolean;
}

export interface CategoryInput {
  readonly code: string;
  readonly name: string;
  readonly parentId: string | null;
}

export interface StorageInput {
  readonly tracksExpiry: boolean;
  readonly tracksSerials: boolean;
  readonly allowedLocationIds: readonly string[];
}

/** A product whose name looks like the one being written. */
export interface SimilarProduct {
  readonly id: string;
  readonly code: string;
  readonly nameAr: string;
  readonly nameEn: string;
}

export interface HistoryChange {
  readonly field: string;
  readonly before: string | null;
  readonly after: string | null;
}

export interface HistoryEntry {
  readonly id: number;
  readonly action: string;
  /** User number; the server does not send the name. */
  readonly userId: string;
  readonly at: string;
  readonly changes: readonly HistoryChange[];
}

/** What a file belongs to. */
export type AttachmentOwner = 'Product' | 'ProductCreationRequest';

export interface Attachment {
  readonly id: string;
  readonly name: string;
  readonly size: number;
  /** False while the server has not finished checking the file; it cannot be opened yet. */
  readonly ready: boolean;
}

export interface ImportRow {
  readonly rowNumber: number;
  readonly code: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
}

export interface ImportResult {
  readonly validCount: number;
  readonly rejectedCount: number;
  readonly importedCount: number;
  readonly rows: readonly ImportRow[];
}

export interface CategoryNode {
  readonly category: Category;
  /** 0 for a main category. */
  readonly depth: number;
  /** Names from the main category down to this one. */
  readonly path: string;
}

/** Puts every category right after its parent, with its depth and full path. */
export function categoryTree(categories: readonly Category[]): readonly CategoryNode[] {
  const children = new Map<string | null, Category[]>();
  for (const category of categories) {
    children.set(category.parentId, [...(children.get(category.parentId) ?? []), category]);
  }
  const walk = (parentId: string | null, depth: number, parentPath: string): CategoryNode[] =>
    (children.get(parentId) ?? []).flatMap((category) => {
      const path = parentPath ? `${parentPath} / ${category.name}` : category.name;
      return [{ category, depth, path }, ...walk(category.id, depth + 1, path)];
    });
  return walk(null, 0, '');
}
