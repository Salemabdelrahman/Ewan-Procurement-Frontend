import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { provideTesting } from '../../../../testing/provide-testing';
import { CustodyGateway } from '../application/custody-gateway';
import { Advance } from '../domain/custody.model';
import { AdvancesTab } from './advances-tab/advances-tab';
import { SettleDialog } from './settle-dialog/settle-dialog';

const ADVANCE: Advance = {
  id: 'a1',
  employeeId: '9',
  employeeName: 'علي الموظف',
  amount: 1000,
  settledAmount: 0,
  outstandingAmount: 1000,
  currencyCode: 'SAR',
  purpose: 'مشتريات نثرية',
  status: 3,
  createdByName: 'منى',
  createdAtUtc: '2026-01-01T00:00:00',
  approvedByName: 'كريم',
  issuedByName: 'سارة',
  issuedAtUtc: '2026-01-02T00:00:00',
  settlements: [],
  canApprove: false,
  canReject: false,
  canIssue: false,
  canSettle: true,
};

function setup() {
  const gateway = {
    operations: vi.fn(() => of({ advances: [ADVANCE], assets: [], candidates: [] })),
    settle: vi.fn(() => of(undefined)),
  };
  const ref = { close: vi.fn() };
  TestBed.configureTestingModule({
    providers: [
      ...provideTesting('ar'),
      { provide: CustodyGateway, useValue: gateway },
      { provide: DIALOG_DATA, useValue: { advance: ADVANCE } },
      { provide: DialogRef, useValue: ref },
    ],
  });
  return { gateway, ref };
}

describe('Custody pages', () => {
  it('offers only the actions the server allows', async () => {
    setup();
    const fixture = TestBed.createComponent(AdvancesTab);
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const buttons = [...element.querySelectorAll('button')].map((b) => b.textContent.trim());
    expect(element.textContent).toContain('علي الموظف');
    expect(buttons).toContain('تسوية');
    expect(buttons).not.toContain('صرف العهدة');
  });

  it('does not settle more than the outstanding amount', async () => {
    const { gateway, ref } = setup();
    const fixture = TestBed.createComponent(SettleDialog);
    await fixture.whenStable();
    const dialog = fixture.componentInstance as unknown as {
      model: { set(value: object): void };
    };
    const submit = async () => {
      (fixture.nativeElement as HTMLElement)
        .querySelector('form')
        ?.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
    };

    dialog.model.set({ documented: 900, returned: 200, evidence: 'INV-5' });
    await submit();
    expect(gateway.settle).not.toHaveBeenCalled();

    dialog.model.set({ documented: 900, returned: 100, evidence: 'INV-5' });
    await submit();
    expect(gateway.settle).toHaveBeenCalledWith('a1', {
      documentedAmount: 900,
      returnedCashAmount: 100,
      evidenceReference: 'INV-5',
    });
    expect(ref.close).toHaveBeenCalledWith(true);
  });
});
