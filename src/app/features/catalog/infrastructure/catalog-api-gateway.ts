import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_BASE_URL } from '@core/config/api-base-url.token';
import { HANDLE_ERROR_LOCALLY } from '@core/http/http-context';
import { PagedResult } from '@shared/models/paged-result';
import { map, Observable } from 'rxjs';
import { CatalogGateway } from '../application/catalog-gateway';
import {
  AccountMapping,
  AccountMappingInput,
  Attachment,
  AttachmentOwner,
  CatalogStatus,
  Category,
  CategoryInput,
  HistoryEntry,
  ImportResult,
  Product,
  ProductConfiguration,
  ProductDetailsInput,
  ProductInput,
  ProductQuery,
  ProductRequest,
  ProductRequestInput,
  RequestStatus,
  SettableStatus,
  SimilarProduct,
  StorageInput,
  UnitConversionInput,
  UnitInput,
  UnitOfMeasure,
  Warehouse,
  WarehouseLimitInput,
} from '../domain/catalog.model';
import {
  AccountMappingDto,
  AccountMappingRequestDto,
  AlternativeUomRequestDto,
  AttachmentDto,
  CreatedProductDto,
  CreateProductCreationRequestDto,
  CreateProductRequestDto,
  CreateUnitOfMeasureRequestDto,
  PaginatedListDto,
  ProductConfigurationDto,
  ProductCreationRequestDto,
  ProductHistoryItemDto,
  ProductImportResultDto,
  ProductStatusChangedDto,
  ProductSummaryDto,
  SimilarProductDto,
  UnitOfMeasureDto,
  UpdateProductRequestDto,
  WarehousePolicyRequestDto,
  WarehouseSummaryDto,
} from './catalog.dto';

/**
 * Adapter for the Catalog endpoints of Digitals.Api (Purchasing module):
 *   GET, POST /products                GET, POST /catalog/units-of-measure
 *   GET, PUT  /products/{id}           PUT  /products/{id}/status
 *   GET  /products/{id}/history        PUT  /products/{id}/storage
 *   GET  /products/similar             POST /products/import
 *   GET, POST /catalog/categories      PUT  /catalog/categories/{id}
 *   GET  /catalog/access               GET, POST /attachments, GET /attachments/{id}
 *   GET  /products/{id}/configuration  POST /products/{id}/uom-conversions
 *   GET  /warehouses                   PUT  /products/{id}/warehouse-policies/{warehouseId}
 *   GET, PUT  /products/{id}/account-mappings
 *   GET, POST /products/creation-requests
 *   POST /products/creation-requests/{requestId}/approve and /reject
 * Responses are plain objects (no ApiEnvelope); errors are ProblemDetails.
 */
@Injectable()
export class CatalogApiGateway extends CatalogGateway {
  private readonly http = inject(HttpClient);
  private readonly api = inject(API_BASE_URL).replace(/\/+$/, '');
  /** Dialogs and row actions show the error themselves. */
  private readonly local = { context: new HttpContext().set(HANDLE_ERROR_LOCALLY, true) };

  override products(query: ProductQuery): Observable<PagedResult<Product>> {
    let params = new HttpParams().set('page', query.page).set('pageSize', query.pageSize);
    if (query.search) {
      params = params.set('query', query.search);
    }
    if (query.status !== null) {
      params = params.set('status', query.status);
    }
    if (query.categoryId) {
      params = params.set('categoryId', query.categoryId);
    }
    return this.http
      .get<PaginatedListDto<ProductSummaryDto>>(`${this.api}/products`, { params })
      .pipe(
        map((page) => ({
          items: page.items.map(toProduct),
          page: page.pageIndex,
          pageSize: page.pageSize,
          totalCount: page.totalCount,
        })),
      );
  }

  override product(productId: string): Observable<Product> {
    return this.http
      .get<ProductSummaryDto>(`${this.api}/products/${productId}`)
      .pipe(map(toProduct));
  }

  override createProduct(input: ProductInput): Observable<Product> {
    const body: CreateProductRequestDto = {
      ...toDetailsDto(input),
      code: input.code,
      type: input.type,
      baseUomId: input.baseUomId,
    };
    return this.http.post<CreatedProductDto>(`${this.api}/products`, body, this.local).pipe(
      // Product.Create always starts as Pending; the response does not repeat these fields.
      map((dto) =>
        toProduct({
          ...body,
          ...dto,
          status: 1,
          tracksExpiry: false,
          tracksSerials: false,
          allowedLocationIds: [],
        }),
      ),
    );
  }

  override updateProduct(productId: string, input: ProductDetailsInput): Observable<void> {
    return this.http
      .put(`${this.api}/products/${productId}`, toDetailsDto(input), this.local)
      .pipe(map(() => undefined));
  }

  override setStorage(productId: string, input: StorageInput): Observable<void> {
    return this.http
      .put(`${this.api}/products/${productId}/storage`, input, this.local)
      .pipe(map(() => undefined));
  }

  override history(productId: string): Observable<readonly HistoryEntry[]> {
    return this.http.get<ProductHistoryItemDto[]>(`${this.api}/products/${productId}/history`).pipe(
      map((items) =>
        items.map((item) => ({
          id: item.id,
          action: item.action,
          userId: item.actorId,
          at: utc(item.occurredAtUtc),
          changes: item.changes,
        })),
      ),
    );
  }

  override similarProducts(
    name: string,
    excludedId: string | null,
  ): Observable<readonly SimilarProduct[]> {
    let params = new HttpParams().set('name', name);
    if (excludedId) {
      params = params.set('excludedProductId', excludedId);
    }
    return this.http
      .get<SimilarProductDto[]>(`${this.api}/products/similar`, { params, ...this.local })
      .pipe(
        map((items) =>
          items.map(({ id, code, arabicName, englishName }) => ({
            id,
            code,
            nameAr: arabicName,
            nameEn: englishName,
          })),
        ),
      );
  }

  override importProducts(file: File, commit: boolean): Observable<ImportResult> {
    const body = new FormData();
    body.append('File', file);
    body.append('Commit', String(commit));
    return this.http
      .post<ProductImportResultDto>(`${this.api}/products/import`, body, this.local)
      .pipe(
        map((result) => ({
          ...result,
          rows: result.rows.map(({ arabicName, englishName, ...row }) => ({
            ...row,
            nameAr: arabicName,
            nameEn: englishName,
          })),
        })),
      );
  }

  override canManage(): Observable<boolean> {
    return this.http
      .get<{ readonly canManage: boolean }>(`${this.api}/catalog/access`, this.local)
      .pipe(map((access) => access.canManage));
  }

  override categories(): Observable<readonly Category[]> {
    return this.http.get<Category[]>(`${this.api}/catalog/categories`);
  }

  override createCategory(input: CategoryInput): Observable<void> {
    return this.http
      .post(`${this.api}/catalog/categories`, input, this.local)
      .pipe(map(() => undefined));
  }

  override updateCategory(category: Category): Observable<void> {
    const { name, parentId, isActive } = category;
    return this.http
      .put(
        `${this.api}/catalog/categories/${category.id}`,
        { name, parentId, isActive },
        this.local,
      )
      .pipe(map(() => undefined));
  }

  override attachments(owner: AttachmentOwner, ownerId: string): Observable<readonly Attachment[]> {
    const params = new HttpParams().set('ownerType', owner).set('ownerId', ownerId);
    return this.http.get<AttachmentDto[]>(`${this.api}/attachments`, { params }).pipe(
      map((items) =>
        items.map((item) => ({
          id: item.id,
          name: item.fileName,
          size: item.length,
          ready: item.scanStatus === 'Clean',
        })),
      ),
    );
  }

  override uploadAttachment(
    owner: AttachmentOwner,
    ownerId: string,
    file: File,
  ): Observable<string> {
    const body = new FormData();
    body.append('OwnerType', owner);
    body.append('OwnerId', ownerId);
    body.append('File', file);
    return this.http
      .post<AttachmentDto>(`${this.api}/attachments`, body, this.local)
      .pipe(map((saved) => saved.id));
  }

  override attachmentContent(attachmentId: string): Observable<Blob> {
    return this.http.get(`${this.api}/attachments/${attachmentId}`, {
      ...this.local,
      responseType: 'blob',
    });
  }

  override setProductStatus(productId: string, status: SettableStatus): Observable<CatalogStatus> {
    return this.http
      .put<ProductStatusChangedDto>(
        `${this.api}/products/${productId}/status`,
        { status },
        this.local,
      )
      .pipe(map((result) => result.status));
  }

  override units(): Observable<readonly UnitOfMeasure[]> {
    return this.http
      .get<UnitOfMeasureDto[]>(`${this.api}/catalog/units-of-measure`)
      .pipe(map((units) => units.map(toUnit)));
  }

  override createUnit(input: UnitInput): Observable<UnitOfMeasure> {
    const body: CreateUnitOfMeasureRequestDto = {
      code: input.code,
      arabicName: input.nameAr,
      englishName: input.nameEn,
      decimalPlaces: input.decimalPlaces,
    };
    return this.http
      .post<UnitOfMeasureDto>(`${this.api}/catalog/units-of-measure`, body, this.local)
      .pipe(map(toUnit));
  }

  override configuration(productId: string): Observable<ProductConfiguration> {
    return this.http
      .get<ProductConfigurationDto>(`${this.api}/products/${productId}/configuration`)
      .pipe(map(toConfiguration));
  }

  override addConversion(productId: string, input: UnitConversionInput): Observable<void> {
    const body: AlternativeUomRequestDto = {
      uomId: input.unitId,
      unitsInBaseUom: input.unitsInBase,
    };
    return this.http
      .post(`${this.api}/products/${productId}/uom-conversions`, body, this.local)
      .pipe(map(() => undefined));
  }

  override setWarehouseLimit(productId: string, input: WarehouseLimitInput): Observable<void> {
    const body: WarehousePolicyRequestDto = {
      minimum: input.minimum,
      maximum: input.maximum,
      reorderPoint: input.reorderPoint,
    };
    return this.http
      .put(
        `${this.api}/products/${productId}/warehouse-policies/${input.warehouseId}`,
        body,
        this.local,
      )
      .pipe(map(() => undefined));
  }

  override warehouses(): Observable<readonly Warehouse[]> {
    return this.http.get<WarehouseSummaryDto[]>(`${this.api}/warehouses`).pipe(
      // Limits can be saved for active warehouses only.
      map((items) =>
        items
          .filter((item) => item.isActive)
          .map(({ id, code, name, locations }) => ({
            id,
            code,
            name,
            locations: locations.filter((location) => location.isActive),
          })),
      ),
    );
  }

  override accountMappings(productId: string): Observable<readonly AccountMapping[]> {
    return this.http
      .get<AccountMappingDto[]>(`${this.api}/products/${productId}/account-mappings`)
      .pipe(map((items) => items.map(toAccountMapping)));
  }

  override setAccountMapping(productId: string, input: AccountMappingInput): Observable<void> {
    const body: AccountMappingRequestDto = {
      purpose: input.purpose,
      accountCode: input.accountCode,
      costCenterId: input.costCenter,
    };
    return this.http
      .put(`${this.api}/products/${productId}/account-mappings`, body, this.local)
      .pipe(map(() => undefined));
  }

  override requests(status: RequestStatus | null): Observable<readonly ProductRequest[]> {
    const params = status === null ? new HttpParams() : new HttpParams().set('status', status);
    return this.http
      .get<ProductCreationRequestDto[]>(`${this.api}/products/creation-requests`, { params })
      .pipe(map((items) => items.map(toRequest)));
  }

  override createRequest(input: ProductRequestInput): Observable<string> {
    const body: CreateProductCreationRequestDto = {
      proposedName: input.name,
      proposedUomId: input.unitId,
      reason: input.reason,
      specifications: input.specifications,
      proposedCategoryId: input.categoryId,
    };
    return this.http
      .post<{ readonly id: string }>(`${this.api}/products/creation-requests`, body, this.local)
      .pipe(map((created) => created.id));
  }

  override approveRequest(requestId: string, productId: string): Observable<void> {
    return this.http
      .post(
        `${this.api}/products/creation-requests/${requestId}/approve`,
        { productId },
        this.local,
      )
      .pipe(map(() => undefined));
  }

  override rejectRequest(requestId: string, reason: string): Observable<void> {
    return this.http
      .post(`${this.api}/products/creation-requests/${requestId}/reject`, { reason }, this.local)
      .pipe(map(() => undefined));
  }
}

function toProduct(dto: ProductSummaryDto): Product {
  return {
    id: dto.id,
    code: dto.code,
    nameAr: dto.arabicName,
    nameEn: dto.englishName,
    type: dto.type,
    baseUomId: dto.baseUomId,
    status: dto.status,
    tracksExpiry: dto.tracksExpiry,
    tracksSerials: dto.tracksSerials,
    categoryId: dto.categoryId,
    description: dto.description,
    aliases: dto.aliases,
    allowedLocationIds: dto.allowedLocationIds,
  };
}

function toDetailsDto(input: ProductDetailsInput): UpdateProductRequestDto {
  return {
    arabicName: input.nameAr,
    englishName: input.nameEn,
    categoryId: input.categoryId,
    description: input.description,
    aliases: input.aliases,
  };
}

function toUnit(dto: UnitOfMeasureDto): UnitOfMeasure {
  return {
    id: dto.id,
    code: dto.code,
    nameAr: dto.arabicName,
    nameEn: dto.englishName,
    decimalPlaces: dto.decimalPlaces,
  };
}

function toConfiguration(dto: ProductConfigurationDto): ProductConfiguration {
  return {
    conversions: dto.alternativeUoms.map((item) => ({
      unitId: item.uomId,
      code: item.code,
      unitsInBase: item.unitsInBaseUom,
    })),
    limits: dto.warehousePolicies.map((item) => ({
      warehouseId: item.warehouseId,
      warehouseCode: item.warehouseCode,
      minimum: item.minimum,
      reorderPoint: item.reorderPoint,
      maximum: item.maximum,
    })),
  };
}

function toAccountMapping(dto: AccountMappingDto): AccountMapping {
  return {
    id: dto.id,
    purpose: dto.purpose,
    accountCode: dto.accountCode,
    costCenter: dto.costCenterId,
    effectiveFrom: utc(dto.effectiveFromUtc),
  };
}

function toRequest(dto: ProductCreationRequestDto): ProductRequest {
  return {
    id: dto.id,
    name: dto.proposedName,
    unitId: dto.proposedUomId,
    reason: dto.reason,
    requestedBy: dto.requestedBy,
    requestedAt: utc(dto.requestedAtUtc),
    status: dto.status,
    specifications: dto.specifications,
    categoryId: dto.proposedCategoryId,
    rejectionReason: dto.rejectionReason,
  };
}

/** Dates read from the database arrive without "Z"; without it the browser treats them as local. */
function utc(value: string): string {
  return /(?:Z|[+-]\d{2}:\d{2})$/.test(value) ? value : `${value}Z`;
}
