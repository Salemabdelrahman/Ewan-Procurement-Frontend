import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '@core/config/api-base-url.token';
import { HANDLE_ERROR_LOCALLY } from '@core/http/http-context';
import { firstValueFrom } from 'rxjs';
import { WarehouseApiGateway } from './warehouse-api-gateway';
import { WarehouseDto } from './warehouse.dto';

const BASE = 'https://api.test/v1';
const WAREHOUSE: WarehouseDto = {
  id: 'w1',
  branchId: '0102',
  code: 'MAIN',
  name: 'المخزن الرئيسي',
  isActive: true,
  locations: [{ id: 'l1', code: 'A-01', name: 'رف أ', isActive: true, stockedProductCount: 2 }],
  managerUserId: '7',
  managerName: 'أحمد',
  allowedProductTypes: [1],
  stockedProductCount: 2,
};

describe('WarehouseApiGateway', () => {
  let gateway: WarehouseApiGateway;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        WarehouseApiGateway,
        { provide: API_BASE_URL, useValue: 'https://api.test/v1/' },
      ],
    });
    gateway = TestBed.inject(WarehouseApiGateway);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('reads a warehouse with its keeper, types and location stock', async () => {
    const result = firstValueFrom(gateway.warehouse('w1'));
    backend.expectOne(`${BASE}/warehouses/w1`).flush(WAREHOUSE);
    const warehouse = await result;
    expect(warehouse.managerId).toBe('7');
    expect(warehouse.productTypes).toEqual([1]);
    expect(warehouse.locations[0].stockedProducts).toBe(2);
  });

  it('sends the search only when there is one', async () => {
    const all = firstValueFrom(gateway.warehouses(''));
    backend.expectOne(`${BASE}/warehouses`).flush([]);
    await all;
    const some = firstValueFrom(gateway.warehouses('MA'));
    backend.expectOne(`${BASE}/warehouses?query=MA`).flush([WAREHOUSE]);
    expect(await some).toHaveLength(1);
  });

  it('creates with the backend field names and returns the id', async () => {
    const result = firstValueFrom(
      gateway.create({
        code: 'W2',
        name: 'x',
        managerId: '7',
        productTypes: [3],
        locations: [{ code: 'a', name: 'a' }],
      }),
    );
    const request = backend.expectOne(`${BASE}/warehouses`);
    expect(request.request.body).toEqual({
      code: 'W2',
      name: 'x',
      managerUserId: '7',
      productTypes: [3],
      locations: [{ code: 'a', name: 'a' }],
    });
    expect(request.request.context.get(HANDLE_ERROR_LOCALLY)).toBe(true);
    request.flush({ id: 'w2' });
    expect(await result).toBe('w2');
  });

  it('changes the status of a location', async () => {
    const result = firstValueFrom(gateway.setLocationStatus('w1', 'l1', false));
    const request = backend.expectOne(`${BASE}/warehouses/w1/locations/l1/status`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ isActive: false });
    request.flush(null);
    await result;
  });
});
