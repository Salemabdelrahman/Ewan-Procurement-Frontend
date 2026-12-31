import { AccountPurpose, CatalogStatus, ProductType, RequestStatus } from '../domain/catalog.model';

/** BuildingBlocks `PaginatedList<T>`. */
export interface PaginatedListDto<T> {
  readonly items: readonly T[];
  readonly totalCount: number;
  readonly pageIndex: number;
  readonly pageSize: number;
  readonly totalPages: number;
  readonly hasPreviousPage: boolean;
  readonly hasNextPage: boolean;
}

/** `ProductSummary` (GET /products, GET /products/{id}). */
export interface ProductSummaryDto {
  readonly id: string;
  readonly code: string;
  readonly arabicName: string;
  readonly englishName: string;
  readonly type: ProductType;
  readonly baseUomId: string;
  readonly status: CatalogStatus;
  readonly tracksExpiry: boolean;
  readonly tracksSerials: boolean;
  readonly categoryId: string | null;
  readonly description: string | null;
  readonly aliases: readonly string[];
  readonly allowedLocationIds: readonly string[];
}

/** `UpdateProductRequest`. */
export interface UpdateProductRequestDto {
  readonly arabicName: string;
  readonly englishName: string;
  readonly categoryId: string | null;
  readonly description: string | null;
  readonly aliases: readonly string[];
}

/** `CreateProductCommand`. */
export interface CreateProductRequestDto extends UpdateProductRequestDto {
  readonly code: string;
  readonly type: ProductType;
  readonly baseUomId: string;
}

/** `CreatedProduct` (201 of POST /products). */
export interface CreatedProductDto {
  readonly id: string;
  readonly code: string;
  readonly arabicName: string;
  readonly englishName: string;
  readonly type: ProductType;
  readonly baseUomId: string;
}

/** `ProductStatusChanged`. */
export interface ProductStatusChangedDto {
  readonly productId: string;
  readonly status: CatalogStatus;
}

/** `UnitOfMeasureItem` and `CreatedUnitOfMeasure` have the same shape. */
export interface UnitOfMeasureDto {
  readonly id: string;
  readonly code: string;
  readonly arabicName: string;
  readonly englishName: string;
  readonly decimalPlaces: number;
}

/** `CreateUnitOfMeasureCommand`. */
export interface CreateUnitOfMeasureRequestDto {
  readonly code: string;
  readonly arabicName: string;
  readonly englishName: string;
  readonly decimalPlaces: number;
}

/** `ProductConfigurationResult`. */
export interface ProductConfigurationDto {
  readonly productId: string;
  readonly baseUomId: string;
  readonly alternativeUoms: readonly {
    readonly uomId: string;
    readonly code: string;
    readonly unitsInBaseUom: number;
  }[];
  readonly warehousePolicies: readonly {
    readonly warehouseId: string;
    readonly warehouseCode: string;
    readonly minimum: number;
    readonly maximum: number;
    readonly reorderPoint: number;
  }[];
}

/** `AlternativeUomRequest`. */
export interface AlternativeUomRequestDto {
  readonly uomId: string;
  readonly unitsInBaseUom: number;
}

/** `WarehouseReorderPolicyRequest`. */
export interface WarehousePolicyRequestDto {
  readonly minimum: number;
  readonly maximum: number;
  readonly reorderPoint: number;
}

/** `WarehouseSummary` (only the fields used here). */
export interface WarehouseSummaryDto {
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

/** `ProductAccountMappingResult`. */
export interface AccountMappingDto {
  readonly id: string;
  readonly productId: string;
  readonly purpose: AccountPurpose;
  readonly accountCode: string;
  readonly costCenterId: string | null;
  readonly effectiveFromUtc: string;
  readonly configuredBy: string;
}

/** `ProductAccountMappingRequest`. */
export interface AccountMappingRequestDto {
  readonly purpose: AccountPurpose;
  readonly accountCode: string;
  readonly costCenterId: string | null;
}

/** `ProductCreationRequestSummary`. */
export interface ProductCreationRequestDto {
  readonly id: string;
  readonly proposedName: string;
  readonly proposedUomId: string;
  readonly reason: string;
  readonly requestedBy: string;
  readonly requestedAtUtc: string;
  readonly status: RequestStatus;
  readonly productId: string | null;
  readonly reviewedBy: string | null;
  readonly specifications: string | null;
  readonly proposedCategoryId: string | null;
  readonly rejectionReason: string | null;
}

/** `CreateProductCreationRequestCommand`. */
export interface CreateProductCreationRequestDto {
  readonly proposedName: string;
  readonly proposedUomId: string;
  readonly reason: string;
  readonly specifications: string | null;
  readonly proposedCategoryId: string | null;
}

/** `ProductHistoryItem`. */
export interface ProductHistoryItemDto {
  readonly id: number;
  readonly action: string;
  readonly actorId: string;
  readonly occurredAtUtc: string;
  readonly changes: readonly {
    readonly field: string;
    readonly before: string | null;
    readonly after: string | null;
  }[];
}

/** `SimilarProduct`. */
export interface SimilarProductDto {
  readonly id: string;
  readonly code: string;
  readonly arabicName: string;
  readonly englishName: string;
  readonly status: CatalogStatus;
}

/** `UploadedAttachment`. */
export interface AttachmentDto {
  readonly id: string;
  readonly fileName: string;
  readonly contentType: string;
  readonly length: number;
  readonly scanStatus: string;
  readonly createdAtUtc: string;
}

/** `ProductImportResult`. */
export interface ProductImportResultDto {
  readonly validCount: number;
  readonly rejectedCount: number;
  readonly importedCount: number;
  readonly rows: readonly {
    readonly rowNumber: number;
    readonly code: string;
    readonly arabicName: string;
    readonly englishName: string;
    readonly errors: readonly string[];
    readonly warnings: readonly string[];
  }[];
}
