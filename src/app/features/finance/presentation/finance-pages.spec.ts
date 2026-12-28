import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { provideTesting } from '../../../../testing/provide-testing';
import { FinanceGateway } from '../application/finance-gateway';
import { InvoiceableOrder, InvoiceDetails, lineTotal } from '../domain/finance.model';
import { InvoiceDetailsPage } from './invoice-details-page/invoice-details-page';
import { InvoiceDialog } from './invoice-dialog/invoice-dialog';

const ORDER: InvoiceableOrder = {
  id: 'o1',
  number: 'PO-1',
  supplierId: 's1',
  supplierName: 'مورد الأمل',
  currencyCode: 'SAR',
  lines: [
    {
      purchaseOrderLineId: 'ol1',
      productName: 'ورق طباعة',
      uomName: 'كرتونة',
      quantity: 6,
      unitPrice: 20,
      taxRate: 15,
      isService: false,
    },
  ],
};

const INVOICE: InvoiceDetails = {
  id: 'i1',
  supplierName: 'مورد الأمل',
  number: 'INV-1',
  invoiceDateUtc: '2026-01-01T00:00:00',
  dueDateUtc: '2026-02-01T00:00:00',
  currencyCode: 'SAR',
  status: 3,
  total: 151.8,
  paidAmount: 0,
  creditedAmount: 0,
  outstandingAmount: 151.8,
  availableToPay: 151.8,
  registeredByName: 'منى',
  matchOverriddenByName: null,
  matchOverrideReason: null,
  canMatch: true,
  canOverride: false,
  canCancel: true,
  canPost: false,
  canRequestPayment: false,
  lines: [
    {
      id: 'l1',
      description: 'ورق طباعة',
      purchaseOrderNumber: 'PO-1',
      quantity: 6,
      unitPrice: 22,
      taxRate: 15,
      total: 151.8,
      orderedUnitPrice: 20,
      orderedTaxRate: 15,
      acceptedQuantity: 6,
    },
  ],
  exceptions: [{ lineId: 'l1', code: 'PriceMismatch' }],
};

function setup(dialogData: unknown = {}) {
  const gateway = {
    invoice: vi.fn(() => of(INVOICE)),
    registerInvoice: vi.fn(() => of('i1')),
  };
  const ref = { close: vi.fn() };
  TestBed.configureTestingModule({
    providers: [
      ...provideTesting('ar'),
      { provide: FinanceGateway, useValue: gateway },
      { provide: DIALOG_DATA, useValue: dialogData },
      { provide: DialogRef, useValue: ref },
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

const element = (fixture: ComponentFixture<unknown>) => fixture.nativeElement as HTMLElement;

describe('Finance pages', () => {
  it('rounds a line total to two decimals like the server', () => {
    expect(lineTotal(3, 33.3333, 15)).toBe(115);
  });

  it('explains why an invoice did not match', async () => {
    setup();
    const fixture = await render(InvoiceDetailsPage, { id: 'i1' });

    expect(element(fixture).textContent).toContain('سعر الوحدة مختلف عن أمر الشراء');
    const buttons = [...element(fixture).querySelectorAll('button')].map((b) =>
      b.textContent.trim(),
    );
    expect(buttons).toContain('مطابقة');
    expect(buttons).not.toContain('طلب دفع');
  });

  it('registers the received quantity at the order price', async () => {
    const { gateway, ref } = setup({ orders: [ORDER] });
    const fixture = await render(InvoiceDialog);
    const dialog = fixture.componentInstance as unknown as {
      model: { update(change: (value: object) => object): void };
    };

    dialog.model.update((value) => ({ ...value, number: 'INV-9', dueDate: '2099-01-01' }));
    element(fixture).querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(gateway.registerInvoice).toHaveBeenCalledWith(
      expect.objectContaining({
        supplierId: 's1',
        lines: [expect.objectContaining({ quantity: 6, unitPrice: 20, taxRate: 15 })],
      }),
    );
    expect(ref.close).toHaveBeenCalledWith('i1');
  });
});
