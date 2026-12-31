import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { provideTesting } from '../../../../../testing/provide-testing';
import { DashboardGateway } from '../../application/dashboard-gateway';
import { DashboardPage } from './dashboard-page';

describe('Dashboard page', () => {
  it('shows every figure with a link to where it comes from', async () => {
    const figures = {
      pendingRequisitions: 3,
      openPurchaseOrderValue: 12500,
      overduePurchaseOrders: 1,
      partiallyReceivedPurchaseOrders: 2,
      overdueApprovals: 4,
      dueInvoices: 5,
      unsettledAdvances: 6,
    };
    TestBed.configureTestingModule({
      providers: [
        ...provideTesting('ar'),
        { provide: DashboardGateway, useValue: { figures: () => of(figures) } },
      ],
    });
    const fixture = TestBed.createComponent(DashboardPage);
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelectorAll('a.tile').length).toBe(7);
    expect(element.textContent).toContain('12,500');
  });
});
