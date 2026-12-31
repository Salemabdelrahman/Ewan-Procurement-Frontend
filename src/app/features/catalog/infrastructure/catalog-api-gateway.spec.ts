import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '@core/config/api-base-url.token';
import { HANDLE_ERROR_LOCALLY } from '@core/http/http-context';
import { firstValueFrom } from 'rxjs';
import { provideTesting } from '../../../../testing/provide-testing';
import { CatalogApiGateway } from './catalog-api-gateway';
import { ProductSummaryDto } from './catalog.dto';

const BASE = 'https://api.test/v1';
const PRODUCT: ProductSummaryDto = {
  id: 'p1',
  code: 'PEN-01',
  arabicName: 'قلم',
  englishName: 'Pen',
  type: 1,
  baseUomId: 'u1',
  status: 2,
  tracksExpiry: false,
  tracksSerials: false,
  categoryId: 'c1',
  description: null,
  aliases: ['بيك'],
  allowedLocationIds: ['l1'],
};

describe('CatalogApiGateway', () => {
  let gateway: CatalogApiGateway;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ...provideTesting('ar'),
        provideHttpClient(),
        provideHttpClientTesting(),
        CatalogApiGateway,
        { provide: API_BASE_URL, useValue: 'https://api.test/v1/' },
      ],
    });
    gateway = TestBed.inject(CatalogApiGateway);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('sends the search as "query" with the status and page, and reads the server page', async () => {
    const result = firstValueFrom(
      gateway.products({ search: 'قلم', status: 2, categoryId: 'c1', page: 2, pageSize: 10 }),
    );
    const request = backend.expectOne((req) => req.url === `${BASE}/products`);
    expect(request.request.params.get('query')).toBe('قلم');
    expect(request.request.params.get('status')).toBe('2');
    expect(request.request.params.get('categoryId')).toBe('c1');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('pageSize')).toBe('10');
    request.flush({
      items: [PRODUCT],
      totalCount: 11,
      pageIndex: 2,
      pageSize: 10,
      totalPages: 2,
      hasPreviousPage: true,
      hasNextPage: false,
    });

    expect(await result).toEqual({
      items: [
        {
          id: 'p1',
          code: 'PEN-01',
          nameAr: 'قلم',
          nameEn: 'Pen',
          type: 1,
          baseUomId: 'u1',
          status: 2,
          tracksExpiry: false,
          tracksSerials: false,
          categoryId: 'c1',
          description: null,
          aliases: ['بيك'],
          allowedLocationIds: ['l1'],
        },
      ],
      page: 2,
      pageSize: 10,
      totalCount: 11,
    });
  });

  it('leaves out an empty search and status', async () => {
    const result = firstValueFrom(
      gateway.products({ search: '', status: null, categoryId: null, page: 1, pageSize: 20 }),
    );
    const request = backend.expectOne((req) => req.url === `${BASE}/products`);
    expect(request.request.params.has('query')).toBe(false);
    expect(request.request.params.has('status')).toBe(false);
    expect(request.request.params.has('categoryId')).toBe(false);
    request.flush({ items: [], totalCount: 0, pageIndex: 1, pageSize: 20 });
    expect((await result).items).toEqual([]);
  });

  it('creates a product with the backend field names and shows it as pending', async () => {
    const result = firstValueFrom(
      gateway.createProduct({
        code: 'PEN-01',
        nameAr: 'قلم',
        nameEn: 'Pen',
        type: 1,
        baseUomId: 'u1',
        categoryId: 'c1',
        description: null,
        aliases: ['بيك'],
      }),
    );
    const request = backend.expectOne(`${BASE}/products`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      code: 'PEN-01',
      arabicName: 'قلم',
      englishName: 'Pen',
      type: 1,
      baseUomId: 'u1',
      categoryId: 'c1',
      description: null,
      aliases: ['بيك'],
    });
    expect(request.request.context.get(HANDLE_ERROR_LOCALLY)).toBe(true);
    request.flush(
      { id: 'p1', code: 'PEN-01', arabicName: 'قلم', englishName: 'Pen', type: 1, baseUomId: 'u1' },
      { status: 201, statusText: 'Created' },
    );
    expect(await result).toMatchObject({ status: 1, categoryId: 'c1', aliases: ['بيك'] });
  });

  it('changes the status with PUT and returns the saved status', async () => {
    const result = firstValueFrom(gateway.setProductStatus('p1', 3));
    const request = backend.expectOne(`${BASE}/products/p1/status`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ status: 3 });
    request.flush({ productId: 'p1', status: 3 });
    expect(await result).toBe(3);
  });

  it('maps units of measure to nameAr / nameEn', async () => {
    const result = firstValueFrom(gateway.units());
    backend
      .expectOne(`${BASE}/catalog/units-of-measure`)
      .flush([
        { id: 'u1', code: 'PCS', arabicName: 'حبة', englishName: 'Piece', decimalPlaces: 0 },
      ]);
    expect(await result).toEqual([
      { id: 'u1', code: 'PCS', nameAr: 'حبة', nameEn: 'Piece', decimalPlaces: 0 },
    ]);
  });

  it('reads the other units and the warehouse limits of a product', async () => {
    const result = firstValueFrom(gateway.configuration('p1'));
    backend.expectOne(`${BASE}/products/p1/configuration`).flush({
      productId: 'p1',
      baseUomId: 'u1',
      alternativeUoms: [{ uomId: 'u2', code: 'BOX', unitsInBaseUom: 12 }],
      warehousePolicies: [
        { warehouseId: 'w1', warehouseCode: 'WH1', minimum: 10, maximum: 100, reorderPoint: 20 },
      ],
    });
    expect(await result).toEqual({
      conversions: [{ unitId: 'u2', code: 'BOX', unitsInBase: 12 }],
      limits: [
        { warehouseId: 'w1', warehouseCode: 'WH1', minimum: 10, reorderPoint: 20, maximum: 100 },
      ],
    });
  });

  it('adds a unit conversion with the backend field names', async () => {
    const result = firstValueFrom(gateway.addConversion('p1', { unitId: 'u2', unitsInBase: 12 }));
    const request = backend.expectOne(`${BASE}/products/p1/uom-conversions`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ uomId: 'u2', unitsInBaseUom: 12 });
    request.flush({});
    await result;
  });

  it('saves warehouse limits on the URL of the warehouse', async () => {
    const result = firstValueFrom(
      gateway.setWarehouseLimit('p1', {
        warehouseId: 'w1',
        minimum: 10,
        reorderPoint: 20,
        maximum: 100,
      }),
    );
    const request = backend.expectOne(`${BASE}/products/p1/warehouse-policies/w1`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ minimum: 10, maximum: 100, reorderPoint: 20 });
    request.flush({});
    await result;
  });

  it('sends the account with its cost center', async () => {
    const result = firstValueFrom(
      gateway.setAccountMapping('p1', { purpose: 1, accountCode: '1201', costCenter: null }),
    );
    const request = backend.expectOne(`${BASE}/products/p1/account-mappings`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({
      purpose: 1,
      accountCode: '1201',
      costCenterId: null,
    });
    request.flush({});
    await result;
  });

  it('reads pending requests and treats their dates as UTC', async () => {
    const result = firstValueFrom(gateway.requests(1));
    const request = backend.expectOne((req) => req.url === `${BASE}/products/creation-requests`);
    expect(request.request.params.get('status')).toBe('1');
    request.flush([
      {
        id: 'r1',
        proposedName: 'سبورة ذكية',
        proposedUomId: 'u1',
        reason: 'قاعة التدريب',
        requestedBy: '7',
        requestedAtUtc: '2026-12-19T10:00:00.123',
        status: 1,
        productId: null,
        reviewedBy: null,
        specifications: '65 بوصة',
        proposedCategoryId: 'c1',
        rejectionReason: null,
      },
    ]);
    expect((await result)[0]).toEqual({
      id: 'r1',
      name: 'سبورة ذكية',
      unitId: 'u1',
      reason: 'قاعة التدريب',
      requestedBy: '7',
      requestedAt: '2026-12-19T10:00:00.123Z',
      status: 1,
      specifications: '65 بوصة',
      categoryId: 'c1',
      rejectionReason: null,
    });
  });

  it('approves a request with the matching product', async () => {
    const result = firstValueFrom(gateway.approveRequest('r1', 'p1'));
    const request = backend.expectOne(`${BASE}/products/creation-requests/r1/approve`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ productId: 'p1' });
    request.flush({});
    await result;
  });

  it('rejects a request with its reason', async () => {
    const result = firstValueFrom(gateway.rejectRequest('r1', 'موجود باسم آخر'));
    const request = backend.expectOne(`${BASE}/products/creation-requests/r1/reject`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ reason: 'موجود باسم آخر' });
    request.flush({});
    await result;
  });

  it('edits the details and the storage of a product', async () => {
    const saved = firstValueFrom(
      gateway.updateProduct('p1', {
        nameAr: 'قلم',
        nameEn: 'Pen',
        categoryId: null,
        description: 'حبر',
        aliases: [],
      }),
    );
    const details = backend.expectOne(`${BASE}/products/p1`);
    expect(details.request.method).toBe('PUT');
    expect(details.request.body).toEqual({
      arabicName: 'قلم',
      englishName: 'Pen',
      categoryId: null,
      description: 'حبر',
      aliases: [],
    });
    details.flush(null, { status: 204, statusText: 'No Content' });
    await saved;

    const input = { tracksExpiry: true, tracksSerials: false, allowedLocationIds: ['l1'] };
    const stored = firstValueFrom(gateway.setStorage('p1', input));
    const storage = backend.expectOne(`${BASE}/products/p1/storage`);
    expect(storage.request.method).toBe('PUT');
    expect(storage.request.body).toEqual(input);
    storage.flush(null, { status: 204, statusText: 'No Content' });
    await stored;
  });

  it('keeps the active locations of each active warehouse only', async () => {
    const result = firstValueFrom(gateway.warehouses());
    const location = { id: 'l1', code: 'A', name: 'رف', isActive: true };
    backend.expectOne(`${BASE}/warehouses`).flush([
      {
        id: 'w1',
        code: 'WH1',
        name: 'الرئيسي',
        isActive: true,
        locations: [location, { ...location, id: 'l2', isActive: false }],
      },
      { id: 'w2', code: 'WH2', name: 'قديم', isActive: false, locations: [] },
    ]);
    const warehouses = await result;
    expect(warehouses.map((item) => item.id)).toEqual(['w1']);
    expect(warehouses[0].locations.map((item) => item.id)).toEqual(['l1']);
  });

  it('sends the import file and says whether to save it', async () => {
    const file = new File(['code'], 'products.csv');
    const result = firstValueFrom(gateway.importProducts(file, false));
    const request = backend.expectOne(`${BASE}/products/import`);
    const body = request.request.body as FormData;
    expect(body.get('Commit')).toBe('false');
    expect((body.get('File') as File).name).toBe('products.csv');
    request.flush({
      validCount: 1,
      rejectedCount: 0,
      importedCount: 0,
      rows: [
        { rowNumber: 2, code: 'A', arabicName: 'أ', englishName: 'a', errors: [], warnings: [] },
      ],
    });
    expect((await result).rows[0]).toEqual({
      rowNumber: 2,
      code: 'A',
      nameAr: 'أ',
      nameEn: 'a',
      errors: [],
      warnings: [],
    });
  });

  it('marks a file as ready only when the server has checked it', async () => {
    const result = firstValueFrom(gateway.attachments('Product', 'p1'));
    const request = backend.expectOne((req) => req.url === `${BASE}/attachments`);
    expect(request.request.params.get('ownerType')).toBe('Product');
    expect(request.request.params.get('ownerId')).toBe('p1');
    const file = { contentType: 'image/png', length: 5, createdAtUtc: '2026-12-19T10:00:00' };
    request.flush([
      { ...file, id: 'f1', fileName: 'a.png', scanStatus: 'Clean' },
      { ...file, id: 'f2', fileName: 'b.png', scanStatus: 'Quarantined' },
    ]);
    expect((await result).map((item) => item.ready)).toEqual([true, false]);
  });
});
