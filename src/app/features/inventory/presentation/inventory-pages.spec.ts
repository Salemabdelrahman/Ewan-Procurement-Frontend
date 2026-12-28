import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SessionStore } from '@core/auth/session-store';
import { Observable, of } from 'rxjs';
import { provideTesting } from '../../../../testing/provide-testing';
import { InventoryGateway } from '../application/inventory-gateway';
import { StockBalance, StockIssue, StockReservation } from '../domain/inventory.model';
import { CorrectionsTab } from './components/corrections-tab/corrections-tab';
import { InventoryPage } from './components/inventory-page/inventory-page';
import { IssueDialog } from './components/issue-dialog/issue-dialog';
import { IssuesTab } from './components/issues-tab/issues-tab';
import { ReservationsTab } from './components/reservations-tab/reservations-tab';
import { ReserveDialog } from './components/reserve-dialog/reserve-dialog';
import { TransferDialog } from './components/transfer-dialog/transfer-dialog';

const BALANCE: StockBalance = {
  id: 'b1',
  warehouseId: 'w1',
  warehouseCode: 'MAIN',
  warehouseName: 'المخزن الرئيسي',
  locationCode: 'A-01',
  productId: 'p1',
  productCode: 'P-001',
  productName: 'ورق طباعة',
  unit: 'BOX',
  lotNumber: null,
  expiresOn: null,
  condition: 1,
  isExpired: false,
  onHand: 10,
  reserved: 2,
  blocked: 0,
  available: 8,
};

const RESERVATION: StockReservation = {
  id: 'r1',
  warehouseId: 'w1',
  warehouseCode: 'MAIN',
  productCode: 'P-001',
  productName: 'ورق طباعة',
  sourceType: 'RequisitionLine',
  beneficiaryId: '7',
  requested: 5,
  issued: 1,
  released: 0,
  remaining: 4,
  createdAt: '2026-12-28T10:00:00Z',
};

const ISSUE: StockIssue = {
  id: 'i1',
  warehouseCode: 'MAIN',
  warehouseName: 'المخزن الرئيسي',
  beneficiaryName: 'أحمد',
  postedAt: '2026-12-28T11:00:00Z',
  acknowledged: false,
  reference: null,
  canAcknowledge: true,
  lines: [{ id: 'il1', productCode: 'P-001', productName: 'ورق طباعة', unit: 'BOX', quantity: 2 }],
};

const QUEUES = {
  transfers: [],
  adjustments: [
    {
      id: 'a1',
      warehouseName: 'المخزن الرئيسي',
      productId: 'p1',
      productCode: 'P-001',
      productName: 'ورق طباعة',
      unit: 'BOX',
      lotNumber: null,
      current: 10,
      delta: -3,
      reasonCode: 'DAMAGE',
      reason: 'تلف',
      requestedBy: 'أحمد',
      canReview: false,
      requestedAt: '2026-12-28T12:00:00Z',
    },
  ],
  counts: [],
  returns: [],
  returnable: [],
};

const page = <T>(items: readonly T[]) => of({ items, page: 1, pageSize: 20, totalCount: 1 });

function setup(dialogData: unknown = {}) {
  const gateway = {
    canOpenBalances: vi.fn(() => of(true)),
    summary: vi.fn(() =>
      of({
        stockedBalances: 1,
        stockedProducts: 1,
        expiredBalances: 0,
        activeReservations: 1,
        pendingAcknowledgements: 1,
      }),
    ),
    balances: vi.fn(() => page([BALANCE])),
    reservations: vi.fn(() => of([RESERVATION])),
    issues: vi.fn(() => page([ISSUE])),
    warehouses: vi.fn(() => of([])),
    beneficiaries: vi.fn(() => of([{ id: '7', name: 'أحمد', userName: 'ahmed' }])),
    queues: vi.fn(() => of(QUEUES)),
    createTransfer: vi.fn((): Observable<void> => of(undefined)),
    reserve: vi.fn((): Observable<void> => of(undefined)),
    issue: vi.fn((): Observable<void> => of(undefined)),
  };
  const ref = { close: vi.fn() };
  TestBed.configureTestingModule({
    providers: [
      ...provideTesting('ar'),
      { provide: InventoryGateway, useValue: gateway },
      { provide: DIALOG_DATA, useValue: dialogData },
      { provide: DialogRef, useValue: ref },
      { provide: SessionStore, useValue: { user: () => ({ id: '7' }), hasPermission: () => true } },
    ],
  });
  return { gateway, ref };
}

async function render<T>(component: Type<T>) {
  const fixture = TestBed.createComponent(component);
  await fixture.whenStable();
  return fixture;
}

const element = (fixture: ComponentFixture<unknown>) => fixture.nativeElement as HTMLElement;

const submit = (fixture: ComponentFixture<unknown>) =>
  element(fixture).querySelector('form')?.dispatchEvent(new Event('submit'));

interface QuantityForm {
  form: { quantity: () => { value: { set(v: number): void } } };
}

describe('Inventory pages', () => {
  it('shows the totals and the balances of the branch', async () => {
    setup();
    const fixture = await render(InventoryPage);

    const text = element(fixture).textContent;
    expect(text).toContain('رصيد أول المدة');
    expect(text).toContain('ورق طباعة');
    expect(text).toContain('المخزن الرئيسي');
  });

  it('does not offer release for requisition reservations', async () => {
    setup();
    const fixture = await render(ReservationsTab);

    const text = element(fixture).textContent;
    expect(text).toContain('طلب احتياج');
    expect(text).toContain('صرف');
    expect(text).not.toContain('فك الحجز');
  });

  it('offers the beneficiary the receipt confirmation', async () => {
    setup();
    const fixture = await render(IssuesTab);

    expect(element(fixture).textContent).toContain('إقرار الاستلام');
  });

  it('does not reserve more than the available quantity', async () => {
    const { gateway, ref } = setup({ balance: BALANCE });
    const fixture = await render(ReserveDialog);
    const dialog = fixture.componentInstance as unknown as QuantityForm;

    dialog.form.quantity().value.set(9);
    submit(fixture);
    await fixture.whenStable();
    expect(gateway.reserve).not.toHaveBeenCalled();

    dialog.form.quantity().value.set(8);
    submit(fixture);
    await fixture.whenStable();
    expect(gateway.reserve).toHaveBeenCalledWith(
      expect.objectContaining({ balanceId: 'b1', quantity: 8 }),
    );
    expect(ref.close).toHaveBeenCalledWith(true);
  });

  it('does not offer the requester the approval of an adjustment', async () => {
    setup();
    const fixture = await render(CorrectionsTab);

    const text = element(fixture).textContent;
    expect(text).toContain('بانتظار مراجع آخر');
    const buttons = [...element(fixture).querySelectorAll('button')].map((b) =>
      b.textContent.trim(),
    );
    expect(buttons).not.toContain('اعتماد');
  });

  it('refuses a transfer line above the available quantity', async () => {
    const { gateway } = setup();
    const fixture = await render(TransferDialog);
    const dialog = fixture.componentInstance as unknown as {
      changeSource(id: string): void;
      changeDestination(id: string): void;
      change(key: number, patch: object): void;
      lines(): readonly { key: number }[];
    };
    dialog.changeSource('w1');
    dialog.changeDestination('w2');
    await fixture.whenStable();
    const key = dialog.lines()[0]?.key ?? 0;

    dialog.change(key, { balanceId: 'b1', quantity: 9 });
    submit(fixture);
    await fixture.whenStable();
    expect(gateway.createTransfer).not.toHaveBeenCalled();

    dialog.change(key, { quantity: 8 });
    submit(fixture);
    await fixture.whenStable();
    expect(gateway.createTransfer).toHaveBeenCalledWith(
      expect.objectContaining({ lines: [{ balanceId: 'b1', quantity: 8 }] }),
    );
  });

  it('issues the remaining quantity to the requisition beneficiary by default', async () => {
    const { gateway } = setup({ reservation: RESERVATION });
    const fixture = await render(IssueDialog);

    submit(fixture);
    await fixture.whenStable();

    expect(gateway.issue).toHaveBeenCalledWith(
      expect.objectContaining({ reservationId: 'r1', beneficiaryId: '7', quantity: 4 }),
    );
  });
});
