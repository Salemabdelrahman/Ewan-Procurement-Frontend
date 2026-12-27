import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '@core/config/api-base-url.token';
import { HANDLE_ERROR_LOCALLY } from '@core/http/http-context';
import { firstValueFrom } from 'rxjs';
import { provideTesting } from '../../../../testing/provide-testing';
import { SupplierApiGateway } from './supplier-api-gateway';
import { SupplierSummaryDto } from './supplier.dto';

const BASE = 'https://api.test/v1';
const SUPPLIER: SupplierSummaryDto = {
  id: 's1',
  code: 'HR-000001',
  legalName: 'شركة التوريد المتحدة',
  taxNumber: '300000000000003',
  currencyCode: 'SAR',
  status: 2,
  currentMaskedIban: 'SA44****1519',
  bankName: 'الراجحي',
  englishName: 'United Supply',
  commercialRegistrationNumber: '1010000000',
  phone: null,
  email: null,
  categoryNameAr: 'تأمين طبي',
  categoryNameEn: 'Medical insurance',
  hrVendorId: 1,
  hrSyncedAtUtc: '2026-12-21T10:00:00Z',
  isInactiveInHr: false,
  paymentTermDays: 30,
  creditLimit: null,
  defaultLeadTimeDays: 7,
  hasPendingBankChange: true,
};

describe('SupplierApiGateway', () => {
  let gateway: SupplierApiGateway;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ...provideTesting('ar'),
        provideHttpClient(),
        provideHttpClientTesting(),
        SupplierApiGateway,
        { provide: API_BASE_URL, useValue: 'https://api.test/v1/' },
      ],
    });
    gateway = TestBed.inject(SupplierApiGateway);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('reads a supplier with its HR identity and its terms', async () => {
    const result = firstValueFrom(gateway.supplier('s1'));
    backend.expectOne(`${BASE}/suppliers/s1`).flush(SUPPLIER);
    const supplier = await result;
    expect(supplier.nameAr).toBe('شركة التوريد المتحدة');
    expect(supplier.nameEn).toBe('United Supply');
    expect(supplier.hrVendorId).toBe(1);
    expect(supplier.hasPendingBankChange).toBe(true);
    expect(supplier.terms).toEqual({
      paymentTermDays: 30,
      creditLimit: null,
      defaultLeadTimeDays: 7,
    });
  });

  it('searches HR vendors and links one, showing errors in the dialog', async () => {
    const vendors = firstValueFrom(gateway.hrVendors('متحدة'));
    const search = backend.expectOne((req) => req.url === `${BASE}/suppliers/hr-vendors`);
    expect(search.request.params.get('query')).toBe('متحدة');
    search.flush([
      {
        vendor: {
          id: 1,
          arabicName: 'شركة التوريد المتحدة',
          englishName: 'United Supply',
          taxNumber: null,
          commercialRegistrationNumber: null,
          currencyCode: 'SAR',
          categoryNameAr: null,
          categoryNameEn: null,
          isInactive: false,
        },
        linkedSupplierId: 's1',
      },
    ]);
    expect((await vendors)[0]).toMatchObject({
      id: 1,
      nameEn: 'United Supply',
      linkedSupplierId: 's1',
    });

    const linked = firstValueFrom(gateway.linkHrVendor(1));
    const link = backend.expectOne(`${BASE}/suppliers/hr-links`);
    expect(link.request.body).toEqual({ hrVendorId: 1 });
    expect(link.request.context.get(HANDLE_ERROR_LOCALLY)).toBe(true);
    link.flush({ id: 's9', code: 'HR-000001' });
    expect(await linked).toBe('s9');
  });

  it('filters bank changes by supplier and sends the rejection reason', async () => {
    const list = firstValueFrom(gateway.bankChanges(null, 's1'));
    const get = backend.expectOne((req) => req.url === `${BASE}/suppliers/bank-change-requests`);
    expect(get.request.params.get('supplierId')).toBe('s1');
    expect(get.request.params.has('status')).toBe(false);
    get.flush([
      {
        id: 'b1',
        supplierId: 's1',
        supplierCode: 'HR-000001',
        supplierName: 'شركة التوريد المتحدة',
        previousMaskedIban: null,
        maskedIban: 'SA44****1519',
        bankName: 'الراجحي',
        requestedBy: '1',
        requestedAtUtc: '2026-12-21T10:00:00Z',
        status: 3,
        approvedBy: null,
        approvedAtUtc: null,
        rejectedBy: '3',
        rejectedAtUtc: '2026-12-21T11:00:00Z',
        rejectionReason: 'الخطاب غير واضح',
        proofCount: 1,
      },
    ]);
    expect((await list)[0]).toMatchObject({
      reviewedBy: '3',
      rejectionReason: 'الخطاب غير واضح',
      proofCount: 1,
    });

    const rejected = firstValueFrom(gateway.rejectBankChange('b1', 'الخطاب غير واضح'));
    const post = backend.expectOne(`${BASE}/suppliers/bank-change-requests/b1/reject`);
    expect(post.request.body).toEqual({ reason: 'الخطاب غير واضح' });
    post.flush(null);
    await rejected;
  });

  it('registers a document valid until the end of the chosen day', async () => {
    const saved = firstValueFrom(
      gateway.registerDocument('s1', {
        type: 'CR',
        number: '1010000000',
        expiresOn: '2027-06-30',
        evidenceId: 'f1',
      }),
    );
    const post = backend.expectOne(`${BASE}/suppliers/s1/documents`);
    expect(post.request.body).toEqual({
      documentType: 'CR',
      documentNumber: '1010000000',
      expiresAtUtc: '2027-06-30T23:59:59Z',
      evidenceReference: 'f1',
    });
    post.flush(null);
    await saved;
  });

  it('offers only active products for qualification', async () => {
    const options = firstValueFrom(gateway.products('ورق'));
    const get = backend.expectOne((req) => req.url === `${BASE}/products`);
    expect(get.request.params.get('status')).toBe('2');
    expect(get.request.params.get('query')).toBe('ورق');
    get.flush({ items: [{ id: 'p1', code: 'PAP-01', arabicName: 'ورق', englishName: 'Paper' }] });
    expect(await options).toEqual([{ id: 'p1', code: 'PAP-01', nameAr: 'ورق', nameEn: 'Paper' }]);
  });

  it('uploads bank-change proof under its own owner type', async () => {
    const uploaded = firstValueFrom(
      gateway.uploadFile('SupplierBankChange', 'b1', new File(['x'], 'letter.pdf')),
    );
    const post = backend.expectOne(`${BASE}/attachments`);
    const body = post.request.body as FormData;
    expect(body.get('OwnerType')).toBe('SupplierBankChange');
    expect(body.get('OwnerId')).toBe('b1');
    post.flush({ id: 'f1' });
    expect(await uploaded).toBe('f1');
  });
});
