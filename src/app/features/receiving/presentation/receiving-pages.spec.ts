import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { provideTesting } from '../../../../testing/provide-testing';
import { ReceivingGateway } from '../application/receiving-gateway';
import { parseSerials, ReceiptDetails, ReceivableOrder } from '../domain/receiving.model';
import { InspectDialog } from './inspect-dialog/inspect-dialog';
import { ReceiptDetailsPage } from './receipt-details-page/receipt-details-page';
import { ReceiptDialog } from './receipt-dialog/receipt-dialog';

const ORDER: ReceivableOrder = {
  id: 'o1',
  number: 'PO-1',
  supplierName: 'مورد الأمل',
  lines: [
    {
      purchaseOrderLineId: 'ol1',
      productId: 'p1',
      productCode: 'P-001',
      productName: 'ورق طباعة',
      uomName: 'كرتونة',
      orderedQuantity: 10,
      acceptedQuantity: 0,
      openQuantity: 10,
      tracksSerials: false,
      tracksExpiry: false,
      requiredByUtc: '2027-01-01T00:00:00',
    },
  ],
};

const RECEIPT: ReceiptDetails = {
  id: 'g1',
  number: 'GRN-1',
  purchaseOrderId: 'o1',
  purchaseOrderNumber: 'PO-1',
  supplierName: 'مورد الأمل',
  warehouseName: 'المخزن الرئيسي',
  receivedByName: 'أحمد',
  receivedAtUtc: '2026-01-01T10:00:00',
  postedByName: null,
  postedAtUtc: null,
  status: 2,
  isReceiver: true,
  canSubmit: false,
  canInspect: false,
  canPost: false,
  canCancel: false,
  lines: [
    {
      id: 'l1',
      productCode: 'P-001',
      productName: 'ورق طباعة',
      uomName: 'كرتونة',
      locationName: null,
      receivedQuantity: 6,
      acceptedQuantity: 0,
      rejectedQuantity: 0,
      heldQuantity: 0,
      lotNumber: null,
      expiresAtUtc: null,
      inspectorName: null,
      defectReason: null,
      serialNumbers: [],
    },
  ],
};

function setup(dialogData: unknown = {}) {
  const gateway = {
    receipt: vi.fn(() => of(RECEIPT)),
    createReceipt: vi.fn(() => of('g1')),
    inspect: vi.fn(() => of(undefined)),
  };
  const ref = { close: vi.fn() };
  TestBed.configureTestingModule({
    providers: [
      ...provideTesting('ar'),
      { provide: ReceivingGateway, useValue: gateway },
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

async function submit(fixture: ComponentFixture<unknown>) {
  element(fixture).querySelector('form')?.dispatchEvent(new Event('submit'));
  await fixture.whenStable();
}

describe('Receiving pages', () => {
  it('splits serial numbers by line and comma', () => {
    expect(parseSerials(' A1\nA2، A3, \n')).toEqual(['A1', 'A2', 'A3']);
  });

  it('tells the receiver that someone else inspects', async () => {
    setup();
    const fixture = await render(ReceiptDetailsPage, { id: 'g1' });

    expect(element(fixture).textContent).toContain('الفحص لازم يعمله شخص تاني');
  });

  it('records the open quantity of the order', async () => {
    const { gateway, ref } = setup({
      order: ORDER,
      warehouses: [{ id: 'w1', name: 'المخزن الرئيسي', locations: [] }],
    });
    const fixture = await render(ReceiptDialog);

    await submit(fixture);

    expect(gateway.createReceipt).toHaveBeenCalledWith(
      expect.objectContaining({
        purchaseOrderId: 'o1',
        warehouseId: 'w1',
        lines: [expect.objectContaining({ receivedQuantity: 10, serialNumbers: [] })],
      }),
    );
    expect(ref.close).toHaveBeenCalledWith('g1');
  });

  it('asks for a reason when part of the delivery is rejected', async () => {
    const { gateway } = setup({ receipt: RECEIPT });
    const fixture = await render(InspectDialog);
    const dialog = fixture.componentInstance as unknown as {
      model: { set(value: object): void };
    };

    dialog.model.set({ lines: [{ accepted: 4, rejected: 2, held: 0, reason: '' }] });
    await submit(fixture);
    expect(gateway.inspect).not.toHaveBeenCalled();

    dialog.model.set({ lines: [{ accepted: 4, rejected: 2, held: 0, reason: 'مبلول' }] });
    await submit(fixture);
    expect(gateway.inspect).toHaveBeenCalledWith('g1', [
      {
        lineId: 'l1',
        acceptedQuantity: 4,
        rejectedQuantity: 2,
        heldQuantity: 0,
        defectReason: 'مبلول',
      },
    ]);
  });
});
