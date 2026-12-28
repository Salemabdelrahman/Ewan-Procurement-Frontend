import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WorkflowGateway } from '@shared/business/workflow/workflow-gateway';
import { of } from 'rxjs';
import { provideTesting } from '../../../../testing/provide-testing';
import { ProcurementGateway } from '../application/procurement-gateway';
import { groupDemands, PurchaseDemand, RfqDetails } from '../domain/procurement.model';
import { DemandsTab } from './demands-tab/demands-tab';
import { DirectOrderDialog } from './direct-order-dialog/direct-order-dialog';
import { RfqDetailsPage } from './rfq-details-page/rfq-details-page';

const DEMAND: PurchaseDemand = {
  demandId: 'd1',
  demandLineId: 'dl1',
  requisitionId: 'r1',
  requisitionLineId: 'rl1',
  requisitionNumber: 'PR-1',
  productId: 'p1',
  productCode: 'P-001',
  productName: 'ورق طباعة',
  uomId: 'u1',
  uomName: 'كرتونة',
  specification: 'A4',
  requiredByUtc: null,
  estimatedUnitPrice: 50,
  quantity: 4,
  inOpenRfq: false,
};

const POLICY = {
  currencyCode: 'SAR',
  directPurchaseBelow: 1000,
  committeeAbove: 10000,
  middleMinimumQuotes: 2,
  highMinimumQuotes: 3,
};

const RFQ: RfqDetails = {
  id: 'q1',
  number: 'RFQ-1',
  currencyCode: 'SAR',
  createdByName: 'سارة',
  closesAtUtc: '2026-01-01T10:00:00',
  status: 2,
  selectedQuotationId: null,
  selectionReason: null,
  committeePending: false,
  canSend: false,
  canQuote: false,
  canAward: true,
  canCancel: true,
  isCreator: false,
  purchaseOrderId: null,
  suppliers: [{ supplierId: 's1', name: 'مورد الأمل', hasQuoted: true }],
  lines: [
    {
      id: 'l1',
      productCode: 'P-001',
      productName: 'ورق طباعة',
      uomName: 'كرتونة',
      specification: 'A4',
      quantity: 4,
      requisitionNumbers: ['PR-1'],
    },
  ],
  quotations: [
    {
      id: 'o1',
      supplierId: 's1',
      supplierName: 'مورد الأمل',
      validUntilUtc: '2027-01-01T10:00:00',
      total: 20000,
      compliant: true,
      expired: false,
      leadTimeDays: 3,
      minimumQuotations: 3,
      committeeRequired: true,
      lines: [{ rfqLineId: 'l1', unitPrice: 5000, taxRate: 0 }],
    },
  ],
};

function setup(dialogData: unknown = {}) {
  const gateway = {
    demands: vi.fn(() =>
      of([DEMAND, { ...DEMAND, demandLineId: 'dl2', inOpenRfq: true, requisitionNumber: 'PR-2' }]),
    ),
    policy: vi.fn(() => of(POLICY)),
    suppliers: vi.fn(() => of([{ id: 's1', code: 'S1', legalName: 'مورد الأمل' }])),
    rfq: vi.fn(() => of(RFQ)),
    createOrder: vi.fn(() => of('o1')),
  };
  const ref = { close: vi.fn() };
  TestBed.configureTestingModule({
    providers: [
      ...provideTesting('ar'),
      { provide: ProcurementGateway, useValue: gateway },
      { provide: WorkflowGateway, useValue: { progress: () => of([]) } },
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

interface DirectForm {
  model: { update(change: (value: object) => object): void };
}

describe('Procurement pages', () => {
  it('adds up the demand lines of one product', () => {
    const [group, ...rest] = groupDemands([
      DEMAND,
      { ...DEMAND, demandLineId: 'dl2', quantity: 6, specification: 'A4' },
    ]);

    expect(rest).toEqual([]);
    expect(group.quantity).toBe(10);
    expect(group.specification).toBe('A4');
    expect(group.allocations.map((item) => item.quantity)).toEqual([4, 6]);
  });

  it('shows the policy and locks demand that is already being quoted', async () => {
    setup();
    const fixture = await render(DemandsTab);

    const text = element(fixture).textContent;
    expect(text).toContain('شراء مباشر');
    expect(text).toContain('في طلب عروض مفتوح');
    const boxes = [...element(fixture).querySelectorAll<HTMLInputElement>('input[type=checkbox]')];
    expect(boxes.map((box) => box.disabled)).toEqual([false, true]);
  });

  it('sends an award above the limit to the committee', async () => {
    setup();
    const fixture = await render(RfqDetailsPage, { id: 'q1' });

    const buttons = [...element(fixture).querySelectorAll('button')].map((b) =>
      b.textContent.trim(),
    );
    expect(buttons).toContain('رفع للجنة');
    expect(buttons).not.toContain('ترسية على المورد');
  });

  it('creates a direct order with the typed price', async () => {
    const { gateway, ref } = setup({ groups: groupDemands([DEMAND]), policy: POLICY });
    const fixture = await render(DirectOrderDialog);
    const dialog = fixture.componentInstance as unknown as DirectForm;

    dialog.model.update((value) => ({
      ...value,
      supplierId: 's1',
      requiredBy: '2027-01-01',
      justification: 'قيمة صغيرة',
    }));
    element(fixture).querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(gateway.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        supplierId: 's1',
        lines: [expect.objectContaining({ quantity: 4, unitPrice: 50, taxRate: 15 })],
      }),
    );
    expect(ref.close).toHaveBeenCalledWith('o1');
  });
});
