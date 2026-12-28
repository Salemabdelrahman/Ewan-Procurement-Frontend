import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '@core/config/api-base-url.token';
import { firstValueFrom } from 'rxjs';
import { InventoryApiGateway } from './inventory-api-gateway';

function setup() {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: API_BASE_URL, useValue: '/api/v1/' },
      InventoryApiGateway,
    ],
  });
  return {
    gateway: TestBed.inject(InventoryApiGateway),
    http: TestBed.inject(HttpTestingController),
  };
}

describe('InventoryApiGateway', () => {
  it('sends the balance filters and maps the page', async () => {
    const { gateway, http } = setup();

    const result = firstValueFrom(
      gateway.balances({
        search: 'ورق',
        warehouseId: 'w1',
        availableOnly: true,
        page: 2,
        pageSize: 10,
      }),
    );
    const request = http.expectOne((r) => r.url === '/api/v1/inventory/balances');
    expect(request.request.params.get('query')).toBe('ورق');
    expect(request.request.params.get('warehouseId')).toBe('w1');
    expect(request.request.params.get('availableOnly')).toBe('true');
    request.flush({
      items: [{ balanceId: 'b1', expiresAtUtc: '2027-01-31T23:59:59', availableQuantity: 4 }],
      page: 2,
      pageSize: 10,
      totalCount: 11,
    });

    const page = await result;
    expect(page.totalCount).toBe(11);
    expect(page.items[0]).toEqual(
      expect.objectContaining({ id: 'b1', expiresOn: '2027-01-31', available: 4 }),
    );
  });

  it('sends an opening balance with the expiry at the end of the day', () => {
    const { gateway, http } = setup();

    gateway
      .openBalance({
        warehouseId: 'w1',
        locationId: 'l1',
        productId: 'p1',
        lotNumber: '  ',
        expiresOn: '2027-01-31',
        condition: 1,
        quantity: 12,
        operationKey: 'key-1',
      })
      .subscribe();

    const request = http.expectOne('/api/v1/inventory/balances/opening');
    expect(request.request.body).toEqual({
      warehouseId: 'w1',
      locationId: 'l1',
      productId: 'p1',
      lotNumber: null,
      expiresAtUtc: '2027-01-31T23:59:59Z',
      condition: 1,
      openingQuantity: 12,
      operationKey: 'key-1',
    });
  });

  it('reserves from one balance as a manual reservation', () => {
    const { gateway, http } = setup();

    gateway
      .reserve({
        productId: 'p1',
        warehouseId: 'w1',
        balanceId: 'b1',
        quantity: 3,
        operationKey: 'key-2',
        sourceId: 's1',
      })
      .subscribe();

    const request = http.expectOne('/api/v1/inventory/reservations');
    expect(request.request.body).toEqual(
      expect.objectContaining({ balanceId: 'b1', sourceType: 'Manual', sourceLineId: 's1' }),
    );
  });

  it('issues a single reservation line', () => {
    const { gateway, http } = setup();

    gateway
      .issue({
        warehouseId: 'w1',
        beneficiaryId: '7',
        reservationId: 'r1',
        quantity: 2,
        operationKey: 'key-3',
      })
      .subscribe();

    const request = http.expectOne('/api/v1/inventory/issues');
    expect(request.request.body.lines).toEqual([{ reservationId: 'r1', quantity: 2 }]);
  });

  it('keeps only active warehouses and locations', async () => {
    const { gateway, http } = setup();

    const result = firstValueFrom(gateway.warehouses());
    http.expectOne('/api/v1/warehouses').flush([
      {
        id: 'w1',
        code: 'MAIN',
        name: 'الرئيسي',
        isActive: true,
        locations: [
          { id: 'l1', code: 'A', name: 'أ', isActive: true },
          { id: 'l2', code: 'B', name: 'ب', isActive: false },
        ],
      },
      { id: 'w2', code: 'OLD', name: 'قديم', isActive: false, locations: [] },
    ]);

    const warehouses = await result;
    expect(warehouses.map((item) => item.id)).toEqual(['w1']);
    expect(warehouses[0].locations.map((item) => item.id)).toEqual(['l1']);
  });
});
