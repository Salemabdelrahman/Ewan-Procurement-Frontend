import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { provideTesting } from '../../../../../testing/provide-testing';
import { ReportsGateway } from '../../application/reports-gateway';
import { ReportsPage } from './reports-page';

describe('Reports page', () => {
  it('shows names and translated values, and asks only for the filters of the report', async () => {
    const gateway = {
      page: vi.fn(() =>
        of({
          items: [
            {
              number: 'PO-1',
              supplierName: 'مورد الأمل',
              status: 5,
              currencyCode: 'SAR',
              orderedValue: 1150,
            },
          ],
          totalCount: 1,
        }),
      ),
      exportCsv: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [...provideTesting('ar'), { provide: ReportsGateway, useValue: gateway }],
    });
    const fixture = TestBed.createComponent(ReportsPage);
    await fixture.whenStable();

    const text = (fixture.nativeElement as HTMLElement).textContent;
    expect(text).toContain('مورد الأمل');
    expect(text).toContain('مستلم جزئياً');
    expect(text).toContain('1,150 SAR');
    expect(gateway.page).toHaveBeenCalledWith('open-purchase-orders', { page: 1, pageSize: 20 });
  });
});
