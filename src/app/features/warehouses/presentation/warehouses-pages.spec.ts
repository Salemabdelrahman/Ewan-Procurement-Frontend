import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SessionStore } from '@core/auth/session-store';
import { Observable, of } from 'rxjs';
import { provideTesting } from '../../../../testing/provide-testing';
import { WarehouseGateway } from '../application/warehouse-gateway';
import { Warehouse } from '../domain/warehouse.model';
import { WarehouseDetailsPage } from './components/warehouse-details-page/warehouse-details-page';
import { WarehouseDialog } from './components/warehouse-dialog/warehouse-dialog';
import { WarehousesPage } from './components/warehouses-page/warehouses-page';

const WAREHOUSE: Warehouse = {
  id: 'w1',
  branchId: '0102',
  code: 'MAIN',
  name: 'المخزن الرئيسي',
  isActive: true,
  managerId: '7',
  managerName: 'أحمد',
  productTypes: [],
  stockedProducts: 3,
  locations: [
    { id: 'l1', code: 'A-01', name: 'رف أ', isActive: true, stockedProducts: 3 },
    { id: 'l2', code: 'B-01', name: 'رف ب', isActive: false, stockedProducts: 0 },
  ],
};

function setup(overrides: Record<string, unknown> = {}, dialogData: unknown = { warehouse: null }) {
  const gateway = {
    canManage: vi.fn(() => of(true)),
    warehouses: vi.fn(() => of([WAREHOUSE])),
    warehouse: vi.fn(() => of(WAREHOUSE)),
    managers: vi.fn(() => of([{ id: '7', name: 'أحمد', userName: 'ahmed' }])),
    create: vi.fn((): Observable<string> => of('w9')),
    update: vi.fn((): Observable<void> => of(undefined)),
    ...overrides,
  };
  const ref = { close: vi.fn() };
  TestBed.configureTestingModule({
    providers: [
      ...provideTesting('ar'),
      { provide: WarehouseGateway, useValue: gateway },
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

const element = (fixture: ComponentFixture<unknown>) => fixture.nativeElement as HTMLElement;

const submit = (fixture: ComponentFixture<unknown>) =>
  element(fixture).querySelector('form')?.dispatchEvent(new Event('submit'));

interface DialogForm {
  form: {
    code: () => { value: { set(v: string): void } };
    name: () => { value: { set(v: string): void } };
    locations: {
      code: () => { value: { set(v: string): void } };
      name: () => { value: { set(v: string): void } };
    }[];
  };
}

describe('Warehouse pages', () => {
  it('lists warehouses with the keeper and a link to the details', async () => {
    setup();
    const fixture = await render(WarehousesPage);
    const link = element(fixture).querySelector('a.name');
    expect(link?.getAttribute('href')).toBe('/warehouses/w1');
    expect(element(fixture).textContent).toContain('أحمد');
    expect(element(fixture).textContent).toContain('كل الأنواع');
    expect(element(fixture).textContent).toContain('إضافة مخزن');
  });

  it('hides the changes from a user who cannot manage', async () => {
    setup({ canManage: vi.fn(() => of(false)) });
    const fixture = await render(WarehousesPage);
    expect(element(fixture).textContent).not.toContain('إضافة مخزن');
  });

  it('shows the figures and the locations of a warehouse', async () => {
    setup();
    const fixture = await render(WarehouseDetailsPage, { id: 'w1' });
    const figures = [...element(fixture).querySelectorAll('.stat-value')].map((item) =>
      item.textContent?.trim(),
    );
    expect(figures).toEqual(['1', '3', 'أحمد']);
    expect(element(fixture).textContent).toContain('رف ب');
    expect(element(fixture).textContent).toContain('موقوف');
  });

  it('does not create a warehouse without a location', async () => {
    const { gateway } = setup();
    const fixture = await render(WarehouseDialog);
    const dialog = fixture.componentInstance as unknown as DialogForm;
    dialog.form.code().value.set('w9');
    dialog.form.name().value.set('مخزن');
    submit(fixture);
    await fixture.whenStable();
    expect(gateway.create).not.toHaveBeenCalled();

    dialog.form.locations[0].code().value.set('a-01');
    dialog.form.locations[0].name().value.set('رف');
    submit(fixture);
    await fixture.whenStable();
    expect(gateway.create).toHaveBeenCalledWith({
      code: 'w9',
      name: 'مخزن',
      managerId: null,
      productTypes: [],
      locations: [expect.objectContaining({ code: 'a-01', name: 'رف' })],
    });
  });

  it('edits without asking for the code or the locations', async () => {
    const { gateway, ref } = setup({}, { warehouse: WAREHOUSE });
    const fixture = await render(WarehouseDialog);
    expect(element(fixture).querySelector('fieldset')).toBeNull();
    submit(fixture);
    await fixture.whenStable();
    expect(gateway.update).toHaveBeenCalledWith(
      'w1',
      expect.objectContaining({ name: 'المخزن الرئيسي', managerId: '7' }),
    );
    expect(ref.close).toHaveBeenCalledWith('w1');
  });
});
