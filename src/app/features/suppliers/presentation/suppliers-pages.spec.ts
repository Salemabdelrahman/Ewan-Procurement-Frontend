import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SessionStore } from '@core/auth/session-store';
import { UploadItem } from '@shared/ui/files/file-upload/file-upload';
import { Observable, of } from 'rxjs';
import { provideTesting } from '../../../../testing/provide-testing';
import { SupplierGateway } from '../application/supplier-gateway';
import { BankChange, Qualification, Supplier } from '../domain/supplier.model';
import { BankChangeDialog } from './components/bank-change-dialog/bank-change-dialog';
import { BankChangesPage } from './components/bank-changes-page/bank-changes-page';
import { DocumentDialog } from './components/document-dialog/document-dialog';
import { SupplierDetailsPage } from './components/supplier-details-page/supplier-details-page';
import { SupplierProductsPage } from './components/supplier-products-page/supplier-products-page';
import { SuppliersPage } from './components/suppliers-page/suppliers-page';

const SUPPLIER: Supplier = {
  id: 's1',
  code: 'HR-000002',
  nameAr: 'شركة التأمين الطبي',
  nameEn: 'Medical Insurance Co',
  taxNumber: '',
  commercialRegistrationNumber: null,
  currencyCode: 'SAR',
  phone: null,
  email: null,
  categoryNameAr: 'تأمين طبي',
  categoryNameEn: 'Medical insurance',
  status: 1,
  currentMaskedIban: null,
  bankName: null,
  hasPendingBankChange: false,
  hrVendorId: 2,
  hrSyncedAt: '2026-12-21T10:00:00Z',
  isInactiveInHr: false,
  terms: { paymentTermDays: 30, creditLimit: null, defaultLeadTimeDays: 7 },
};
const CHANGE: BankChange = {
  id: 'b1',
  supplierId: 's1',
  supplierCode: 'HR-000002',
  supplierName: 'شركة التأمين الطبي',
  previousMaskedIban: null,
  maskedIban: 'SA44****1519',
  bankName: 'الراجحي',
  requestedBy: '9',
  requestedAt: '2026-12-21T10:00:00Z',
  status: 1,
  reviewedBy: null,
  reviewedAt: null,
  rejectionReason: null,
  proofCount: 1,
};
const QUALIFICATION: Qualification = {
  id: 'q1',
  supplierId: 's1',
  supplierCode: 'HR-000002',
  supplierName: 'شركة التأمين الطبي',
  productId: 'p1',
  productCode: 'PAP-01',
  productNameAr: 'ورق تصوير',
  productNameEn: 'Copy paper',
  supplierSku: 'A4-80',
  leadTimeDays: 5,
  isPreferred: true,
  status: 1,
  requestedBy: '9',
  requestedAt: '2026-12-21T10:00:00Z',
  reviewedBy: null,
};

function setup(overrides: Record<string, unknown> = {}, dialogData: unknown = {}) {
  const gateway = {
    canManage: vi.fn(() => of(true)),
    suppliers: vi.fn(() => of([{ ...SUPPLIER, isInactiveInHr: true }])),
    supplier: vi.fn(() => of(SUPPLIER)),
    bankChanges: vi.fn(() => of([CHANGE, { ...CHANGE, id: 'b2', requestedBy: '7' }])),
    compliance: vi.fn(() =>
      of({ documents: [], missingDocumentTypes: ['CR'], isCompliant: false }),
    ),
    qualifications: vi.fn(() => of([QUALIFICATION])),
    approveQualification: vi.fn((): Observable<void> => of(undefined)),
    requestBankChange: vi.fn(() => of('b9')),
    uploadFile: vi.fn(() => of('f1')),
    registerDocument: vi.fn((): Observable<void> => of(undefined)),
    ...overrides,
  };
  const ref = { close: vi.fn() };
  TestBed.configureTestingModule({
    providers: [
      ...provideTesting('ar'),
      { provide: SupplierGateway, useValue: gateway },
      { provide: DIALOG_DATA, useValue: dialogData },
      { provide: DialogRef, useValue: ref },
      { provide: SessionStore, useValue: { user: () => ({ id: '7' }) } },
    ],
  });
  return { gateway, ref };
}

async function render<T>(component: Type<T>, inputs: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(component);
  for (const [name, value] of Object.entries(inputs)) {
    fixture.componentRef.setInput(name, value);
  }
  await fixture.whenStable();
  return fixture;
}

const textOf = (fixture: ComponentFixture<unknown>) =>
  (fixture.nativeElement as HTMLElement).textContent;

const labelled = (fixture: ComponentFixture<unknown>, label: string) =>
  [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].filter(
    (button) => button.getAttribute('aria-label') === label,
  );

const submit = (fixture: ComponentFixture<unknown>) =>
  (fixture.nativeElement as HTMLElement).querySelector('form')?.dispatchEvent(new Event('submit'));

const readyFile = (name: string): UploadItem =>
  ({ id: name, file: new File(['x'], name), status: 'ready' }) as unknown as UploadItem;

describe('Supplier pages', () => {
  it('lists suppliers with a link to the details and the HR state', async () => {
    setup();
    const fixture = await render(SuppliersPage);
    const link = (fixture.nativeElement as HTMLElement).querySelector('a.name');
    expect(link?.textContent).toContain('شركة التأمين الطبي');
    expect(link?.getAttribute('href')).toBe('/suppliers/s1');
    expect(textOf(fixture)).toContain('موقوف في الموارد البشرية');
    expect(textOf(fixture)).toContain('ربط مورد من الموارد البشرية');
  });

  it('shows the HR identity, the missing VAT number and the missing papers', async () => {
    setup();
    const text = textOf(await render(SupplierDetailsPage, { id: 's1' }));
    expect(text).toContain('Medical Insurance Co');
    expect(text).toContain('لا يوجد رقم ضريبي');
    expect(text).toContain('لا يوجد حساب معتمد');
    expect(text).toContain('السجل التجاري');
    expect(text).toContain('ورق تصوير');
  });

  it('lets the checker decide only on requests made by someone else', async () => {
    setup();
    const fixture = await render(BankChangesPage);
    expect(labelled(fixture, 'اعتماد')).toHaveLength(1);
    expect(labelled(fixture, 'رفض')).toHaveLength(1);
  });

  it('approves a supplier product straight from the queue', async () => {
    const { gateway } = setup();
    const fixture = await render(SupplierProductsPage);
    expect(textOf(fixture)).toContain('مفضّل');
    labelled(fixture, 'اعتماد')[0].click();
    await fixture.whenStable();
    expect(gateway.approveQualification).toHaveBeenCalledWith('q1');
  });

  it('refuses a bank change without proof or with a wrong IBAN', async () => {
    const { gateway } = setup({}, { supplierId: 's1', supplierCode: 'HR-000002' });
    const fixture = await render(BankChangeDialog);
    const dialog = fixture.componentInstance as unknown as {
      form: {
        iban: () => { value: { set(v: string): void } };
        bankName: () => { value: { set(v: string): void } };
      };
      files: { set(items: readonly UploadItem[]): void };
    };
    dialog.form.iban().value.set('SA12');
    dialog.form.bankName().value.set('الراجحي');
    [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll('button[type=submit]'),
    ][0]?.dispatchEvent(new Event('click'));
    submit(fixture);
    await fixture.whenStable();
    expect(textOf(fixture)).toContain('أرفق إثبات الحساب');
    expect(textOf(fixture)).toContain('أدخل آيبان سعودي');
    expect(gateway.requestBankChange).not.toHaveBeenCalled();

    dialog.files.set([readyFile('letter.pdf')]);
    dialog.form.iban().value.set('sa44 2000 0001 2345 6789 1234');
    submit(fixture);
    await fixture.whenStable();
    expect(gateway.requestBankChange).toHaveBeenCalledWith('s1', {
      iban: 'SA4420000001234567891234',
      bankName: 'الراجحي',
    });
    expect(gateway.uploadFile).toHaveBeenCalledWith('SupplierBankChange', 'b9', expect.any(File));
  });

  it('uploads the scan first and then registers the document with it', async () => {
    const { gateway, ref } = setup({}, { supplierId: 's1', type: 'CR' });
    const fixture = await render(DocumentDialog);
    const dialog = fixture.componentInstance as unknown as {
      form: {
        number: () => { value: { set(v: string): void } };
        expiresOn: () => { value: { set(v: string): void } };
      };
      files: { set(items: readonly UploadItem[]): void };
    };
    dialog.form.number().value.set('1010000000');
    dialog.form.expiresOn().value.set('2030-01-31');
    dialog.files.set([readyFile('cr.pdf')]);
    submit(fixture);
    await fixture.whenStable();
    expect(gateway.uploadFile).toHaveBeenCalledWith('Supplier', 's1', expect.any(File));
    expect(gateway.registerDocument).toHaveBeenCalledWith('s1', {
      type: 'CR',
      number: '1010000000',
      expiresOn: '2030-01-31',
      evidenceId: 'f1',
    });
    expect(ref.close).toHaveBeenCalledWith(true);
  });
});
