import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WorkflowGateway } from '@shared/business/workflow/workflow-gateway';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { of } from 'rxjs';
import { provideTesting } from '../../../../testing/provide-testing';
import { RequisitionGateway } from '../application/requisition-gateway';
import { RequisitionDetails, RequisitionSummary } from '../domain/requisition.model';
import { RequisitionDetailsPage } from './requisition-details-page/requisition-details-page';
import { RequisitionFormPage } from './requisition-form-page/requisition-form-page';
import { RequisitionsPage } from './requisitions-page/requisitions-page';

const SUMMARY: RequisitionSummary = {
  id: 'pr1',
  number: 'PR-202612-1',
  requesterName: 'علي',
  beneficiaryName: 'سارة',
  warehouseName: 'المخزن الرئيسي',
  priority: 1,
  status: 2,
  requestDateUtc: '2026-12-28T10:00:00Z',
  purpose: 'احتياج المكتب',
  linesCount: 1,
  estimatedTotal: 1000,
  isMine: true,
};

const DETAILS: RequisitionDetails = {
  id: 'pr1',
  number: 'PR-202612-1',
  departmentId: '10',
  departmentName: 'المشتريات',
  requesterName: 'علي',
  beneficiaryId: '9',
  beneficiaryName: 'علي',
  warehouseId: 'w1',
  warehouseName: 'المخزن الرئيسي',
  priority: 1,
  purpose: 'احتياج المكتب',
  status: 1,
  revision: 3,
  requestDateUtc: '2026-12-28T10:00:00',
  estimatedTotal: 200,
  canEdit: true,
  canWithdraw: true,
  canCancelRemainder: false,
  canAllocate: false,
  lines: [
    {
      id: 'l1',
      productId: 'p1',
      productCode: 'ST-01',
      productDescription: 'ورق طباعة',
      uomId: 'u1',
      uomName: 'كرتونة',
      specifications: '',
      estimatedUnitPrice: 100,
      requestedDeliveryDateUtc: null,
      requestedQuantity: 2,
      reservedQuantity: 0,
      issuedQuantity: 0,
      acknowledgedQuantity: 0,
      demandedQuantity: 0,
      cancelledQuantity: 0,
      outstandingQuantity: 2,
      availableQuantity: 4,
    },
  ],
};

function setup() {
  const gateway = {
    list: vi.fn(() => of({ items: [SUMMARY], page: 1, pageSize: 20, totalCount: 1 })),
    get: vi.fn(() => of(DETAILS)),
    lookups: vi.fn(() =>
      of({
        warehouses: [{ id: 'w1', code: 'MAIN', name: 'المخزن الرئيسي' }],
        departments: [{ id: '10', name: 'المشتريات' }],
        defaultDepartmentId: '10',
        currentUser: { id: '9', name: 'علي', userName: 'staff' },
      }),
    ),
    products: vi.fn(() => of([])),
    beneficiaries: vi.fn(() => of([])),
    create: vi.fn(() => of({ id: 'pr1', revision: 1 })),
    update: vi.fn(() => of({ id: 'pr1', revision: 4 })),
    submit: vi.fn(() => of(undefined)),
    allocate: vi.fn(() => of({ reservedQuantity: 1, shortageQuantity: 0 })),
    cancel: vi.fn(() => of(undefined)),
  };
  TestBed.configureTestingModule({
    providers: [
      provideTesting(),
      { provide: RequisitionGateway, useValue: gateway },
      { provide: WorkflowGateway, useValue: { progress: () => of([]) } },
      { provide: DialogService, useValue: { confirm: () => Promise.resolve(true) } },
    ],
  });
  return gateway;
}

async function settle<T>(fixture: ComponentFixture<T>): Promise<HTMLElement> {
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

const button = (element: HTMLElement, text: string): HTMLButtonElement =>
  Array.from(element.querySelectorAll('button')).find((item) => item.textContent?.includes(text))!;

describe('requisition pages', () => {
  it('lists my requisitions first', async () => {
    const gateway = setup();

    const element = await settle(TestBed.createComponent(RequisitionsPage));

    expect(gateway.list).toHaveBeenCalledWith(
      expect.objectContaining({ mine: true, status: null, page: 1 }),
    );
    expect(element.textContent).toContain('PR-202612-1');
    expect(element.textContent).toContain('Pending approval');
  });

  it('submits a draft with its current revision', async () => {
    const gateway = setup();
    const fixture = TestBed.createComponent(RequisitionDetailsPage);
    fixture.componentRef.setInput('id', 'pr1');
    const element = await settle(fixture);

    button(element, 'Submit for approval').click();
    await fixture.whenStable();

    expect(gateway.submit).toHaveBeenCalledWith('pr1', 3);
    expect(element.textContent).not.toContain('Check stock and reserve');
  });

  it('cancels after confirmation', async () => {
    const gateway = setup();
    const fixture = TestBed.createComponent(RequisitionDetailsPage);
    fixture.componentRef.setInput('id', 'pr1');
    const element = await settle(fixture);

    button(element, 'Cancel requisition').click();
    await fixture.whenStable();

    expect(gateway.cancel).toHaveBeenCalledWith('pr1', expect.any(String));
  });

  it('refuses to save without products', async () => {
    const gateway = setup();
    const element = await settle(TestBed.createComponent(RequisitionFormPage));

    button(element, 'Save draft').click();
    await settle(TestBed.createComponent(RequisitionsPage));

    expect(gateway.create).not.toHaveBeenCalled();
  });

  it('saves an edited requisition with its revision', async () => {
    const gateway = setup();
    const fixture = TestBed.createComponent(RequisitionFormPage);
    fixture.componentRef.setInput('id', 'pr1');
    const element = await settle(fixture);

    button(element, 'Save draft').click();
    await fixture.whenStable();

    expect(gateway.update).toHaveBeenCalledWith(
      'pr1',
      3,
      expect.objectContaining({ departmentId: '10', warehouseId: 'w1', beneficiaryId: '9' }),
    );
  });
});
