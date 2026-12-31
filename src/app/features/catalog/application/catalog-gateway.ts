import { PagedResult } from '@shared/models/paged-result';
import { Observable } from 'rxjs';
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

export abstract class CatalogGateway {
  abstract products(query: ProductQuery): Observable<PagedResult<Product>>;
  abstract product(productId: string): Observable<Product>;
  abstract createProduct(input: ProductInput): Observable<Product>;
  abstract setProductStatus(productId: string, status: SettableStatus): Observable<CatalogStatus>;

  abstract updateProduct(productId: string, input: ProductDetailsInput): Observable<void>;
  abstract setStorage(productId: string, input: StorageInput): Observable<void>;
  /** Newest change first. */
  abstract history(productId: string): Observable<readonly HistoryEntry[]>;
  abstract similarProducts(
    name: string,
    excludedId: string | null,
  ): Observable<readonly SimilarProduct[]>;
  /** Checks the file; saves the valid rows only when `commit` is true. */
  abstract importProducts(file: File, commit: boolean): Observable<ImportResult>;

  /** Whether the signed-in user may change the catalog. */
  abstract canManage(): Observable<boolean>;
  abstract categories(): Observable<readonly Category[]>;
  abstract createCategory(input: CategoryInput): Observable<void>;
  abstract updateCategory(category: Category): Observable<void>;

  abstract attachments(owner: AttachmentOwner, ownerId: string): Observable<readonly Attachment[]>;
  /** Returns the id of the saved file. */
  abstract uploadAttachment(
    owner: AttachmentOwner,
    ownerId: string,
    file: File,
  ): Observable<string>;
  abstract attachmentContent(attachmentId: string): Observable<Blob>;

  abstract units(): Observable<readonly UnitOfMeasure[]>;
  abstract createUnit(input: UnitInput): Observable<UnitOfMeasure>;

  /** Other units and warehouse limits of one product. */
  abstract configuration(productId: string): Observable<ProductConfiguration>;
  abstract addConversion(productId: string, input: UnitConversionInput): Observable<void>;
  /** Adds the limits of a warehouse, or replaces them. */
  abstract setWarehouseLimit(productId: string, input: WarehouseLimitInput): Observable<void>;
  abstract warehouses(): Observable<readonly Warehouse[]>;

  abstract accountMappings(productId: string): Observable<readonly AccountMapping[]>;
  /** Adds an account, or replaces the one with the same purpose and cost center. */
  abstract setAccountMapping(productId: string, input: AccountMappingInput): Observable<void>;

  abstract requests(status: RequestStatus | null): Observable<readonly ProductRequest[]>;
  /** Returns the id of the new request. */
  abstract createRequest(input: ProductRequestInput): Observable<string>;
  /** Links the request to an active product. The requester cannot approve their own request. */
  abstract approveRequest(requestId: string, productId: string): Observable<void>;
  abstract rejectRequest(requestId: string, reason: string): Observable<void>;
}
