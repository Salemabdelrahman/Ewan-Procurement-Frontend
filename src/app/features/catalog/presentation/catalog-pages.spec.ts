import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SessionStore } from '@core/auth/session-store';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { UploadItem } from '@shared/ui/files/file-upload/file-upload';
import { Observable, of, throwError } from 'rxjs';
import { provideTesting } from '../../../../testing/provide-testing';
import { CatalogGateway } from '../application/catalog-gateway';
import {
  Category,
  categoryTree,
  Product,
  ProductRequest,
  UnitOfMeasure,
} from '../domain/catalog.model';
import { CategoriesPage } from './components/categories-page/categories-page';
import { CategoryDialog } from './components/category-dialog/category-dialog';
import { ProductDetailsPage } from './components/product-details-page/product-details-page';
import { ProductDialog } from './components/product-dialog/product-dialog';
import { ProductImportDialog } from './components/product-import-dialog/product-import-dialog';
import { ProductRequestDialog } from './components/product-request-dialog/product-request-dialog';
import { ProductRequestsPage } from './components/product-requests-page/product-requests-page';
import { ProductsPage } from './components/products-page/products-page';
import { RequestReviewDialog } from './components/request-review-dialog/request-review-dialog';
import { SimilarProducts } from './components/similar-products/similar-products';
import { UnitOfMeasureDialog } from './components/unit-of-measure-dialog/unit-of-measure-dialog';
import { UnitsOfMeasurePage } from './components/units-of-measure-page/units-of-measure-page';
import { WarehouseLimitDialog } from './components/warehouse-limit-dialog/warehouse-limit-dialog';

const PIECE: UnitOfMeasure = {
  id: 'u1',
  code: 'PCS',
  nameAr: 'حبة',
  nameEn: 'Piece',
  decimalPlaces: 0,
};
const BOX: UnitOfMeasure = { ...PIECE, id: 'u2', code: 'BOX', nameAr: 'كرتونة', nameEn: 'Box' };
const PEN: Product = {
  id: 'p1',
  code: 'PEN-01',
  nameAr: 'قلم أزرق',
  nameEn: 'Blue pen',
  type: 1,
  baseUomId: 'u1',
  status: 2,
  tracksExpiry: false,
  tracksSerials: false,
  categoryId: 'c2',
  description: null,
  aliases: ['بيك'],
  allowedLocationIds: ['l1'],
};
const STATIONERY: Category = {
  id: 'c1',
  code: 'ST',
  name: 'أدوات مكتبية',
  parentId: null,
  isActive: true,
};
const PENS: Category = { ...STATIONERY, id: 'c2', code: 'PN', name: 'أقلام', parentId: 'c1' };
const CLEANING: Category = { ...STATIONERY, id: 'c3', code: 'CL', name: 'نظافة' };
const REQUEST: ProductRequest = {
  id: 'r1',
  name: 'سبورة ذكية',
  unitId: 'u1',
  reason: 'قاعة التدريب',
  requestedBy: '7',
  requestedAt: '2026-12-19T10:00:00Z',
  status: 1,
  specifications: '65 بوصة',
  categoryId: 'c1',
  rejectionReason: null,
};

function setup(overrides: Record<string, unknown> = {}, dialogData: unknown = {}) {
  const gateway = {
    products: vi.fn(() => of({ items: [PEN], page: 1, pageSize: 20, totalCount: 1 })),
    product: vi.fn(() => of(PEN)),
    units: vi.fn(() => of([PIECE, BOX])),
    configuration: vi.fn(() =>
      of({ conversions: [{ unitId: 'u2', code: 'BOX', unitsInBase: 12 }], limits: [] }),
    ),
    canManage: vi.fn(() => of(true)),
    categories: vi.fn(() => of([STATIONERY, CLEANING, PENS])),
    attachments: vi.fn(() => of([])),
    history: vi.fn(() =>
      of([
        {
          id: 1,
          action: 'StatusChanged',
          userId: '9',
          at: '2026-12-19T10:00:00Z',
          changes: [
            { field: 'productId', before: null, after: 'hidden-id' },
            { field: 'status', before: '1', after: '2' },
          ],
        },
      ]),
    ),
    similarProducts: vi.fn(() => of([PEN])),
    warehouses: vi.fn(() =>
      of([
        {
          id: 'w1',
          code: 'WH1',
          name: 'الرئيسي',
          locations: [{ id: 'l1', code: 'A', name: 'رف 1' }],
        },
      ]),
    ),
    updateProduct: vi.fn((): Observable<void> => of(undefined)),
    rejectRequest: vi.fn((): Observable<void> => of(undefined)),
    accountMappings: vi.fn(() => of([])),
    requests: vi.fn(() => of([REQUEST, { ...REQUEST, id: 'r2', requestedBy: '9' }])),
    approveRequest: vi.fn((): Observable<void> => of(undefined)),
    setWarehouseLimit: vi.fn((): Observable<void> => of(undefined)),
    ...overrides,
  };
  const ref = { close: vi.fn() };
  TestBed.configureTestingModule({
    providers: [
      ...provideTesting('ar'),
      { provide: CatalogGateway, useValue: gateway },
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

const buttonOf = (fixture: ComponentFixture<unknown>, label: string) =>
  [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].find((button) =>
    button.textContent.includes(label),
  );

/** The exact label: the status filter also contains this word. */
const reviewButtons = (fixture: ComponentFixture<unknown>) =>
  [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].filter(
    (button) => button.textContent.trim() === 'مراجعة',
  );

const submit = (fixture: ComponentFixture<unknown>) =>
  (fixture.nativeElement as HTMLElement).querySelector('form')?.dispatchEvent(new Event('submit'));

describe('Catalog pages', () => {
  it('lists products with a link to the details', async () => {
    setup();
    const fixture = await render(ProductsPage);
    const link = (fixture.nativeElement as HTMLElement).querySelector('a.name');
    expect(link?.textContent).toContain('قلم أزرق');
    expect(link?.getAttribute('href')).toBe('/catalog/products/p1');
  });

  it('does not allow adding a product before there is a unit', async () => {
    setup({ units: () => of([]) });
    const fixture = await render(ProductsPage);
    expect(buttonOf(fixture, 'إضافة منتج')?.hasAttribute('disabled')).toBe(true);
  });

  it('lists the units of measure', async () => {
    setup();
    expect(textOf(await render(UnitsOfMeasurePage))).toContain('كرتونة');
  });

  it('shows the unit conversion in the product details', async () => {
    setup();
    const fixture = await render(ProductDetailsPage, { id: 'p1' });
    expect(textOf(fixture)).toContain('12 حبة');
    expect(textOf(fixture)).toContain('حدود المخزون');
  });

  it('hides the stock limits of a service', async () => {
    setup({ product: () => of({ ...PEN, type: 4 }) });
    const fixture = await render(ProductDetailsPage, { id: 'p1' });
    expect(textOf(fixture)).not.toContain('حدود المخزون');
  });

  it('shows the category path, the storage places and the history of a product', async () => {
    setup();
    const text = textOf(await render(ProductDetailsPage, { id: 'p1' }));
    expect(text).toContain('أدوات مكتبية / أقلام');
    expect(text).toContain('الرئيسي / رف 1');
    expect(text).toContain('تغيير الحالة');
    expect(text).toContain('بانتظار التفعيل');
    expect(text).not.toContain('hidden-id');
  });

  it('hides every change button from a user who may only read', async () => {
    setup({ canManage: () => of(false) });
    for (const [page, inputs] of [
      [ProductsPage, {}],
      [CategoriesPage, {}],
      [UnitsOfMeasurePage, {}],
      [ProductDetailsPage, { id: 'p1' }],
    ] as const) {
      const fixture = await render<unknown>(page, inputs);
      for (const label of ['إضافة', 'تعديل', 'إيقاف', 'استيراد', 'ربط حساب']) {
        expect(buttonOf(fixture, label)).toBeUndefined();
      }
    }
    const requests = await render(ProductRequestsPage);
    expect(reviewButtons(requests)).toHaveLength(0);
  });

  it('lists every category under its parent', async () => {
    setup();
    const fixture = await render(CategoriesPage);
    const names = [...(fixture.nativeElement as HTMLElement).querySelectorAll('tbody tr')].map(
      (row) => row.querySelector('span')?.textContent,
    );
    expect(names).toEqual(['أدوات مكتبية', 'أقلام', 'نظافة']);
    expect(categoryTree([STATIONERY, CLEANING, PENS])[1].path).toBe('أدوات مكتبية / أقلام');
  });

  it('lets a user review the requests of others only', async () => {
    const { gateway } = setup();
    const fixture = await render(ProductRequestsPage);
    expect(gateway.requests).toHaveBeenCalledWith(1);
    expect(textOf(fixture)).toContain('طلبك');
    expect(reviewButtons(fixture)).toHaveLength(1);
  });
});

describe('Catalog dialogs', () => {
  it('opens the product and unit forms', async () => {
    setup({}, { units: [PIECE], categories: [] });
    expect(textOf(await render(ProductDialog))).toContain('وحدة القياس الأساسية');
    expect(textOf(await render(UnitOfMeasureDialog))).toContain('الخانات العشرية');
  });

  it('looks for the requested name and approves with the chosen product', async () => {
    const { gateway, ref } = setup({}, { request: REQUEST, unitName: 'حبة' });
    const fixture = await render(RequestReviewDialog);
    expect(gateway.products).toHaveBeenCalledWith({
      search: 'سبورة ذكية',
      status: 2,
      categoryId: null,
      page: 1,
      pageSize: 50,
    });

    const dialog = fixture.componentInstance as unknown as {
      productId: { set(id: string): void };
    };
    dialog.productId.set('p1');
    await fixture.whenStable();
    buttonOf(fixture, 'ربط وموافقة')?.click();
    await fixture.whenStable();
    expect(gateway.approveRequest).toHaveBeenCalledWith('r1', 'p1');
    expect(ref.close).toHaveBeenCalledWith('approved');
  });

  it('rejects a request with the written reason', async () => {
    const { gateway, ref } = setup({}, { request: REQUEST, unitName: 'حبة', categoryName: '—' });
    vi.spyOn(TestBed.inject(DialogService), 'askReason').mockResolvedValue('موجود باسم آخر');
    const fixture = await render(RequestReviewDialog);
    expect(textOf(fixture)).toContain('65 بوصة');
    buttonOf(fixture, 'رفض الطلب')?.click();
    await fixture.whenStable();
    expect(gateway.rejectRequest).toHaveBeenCalledWith('r1', 'موجود باسم آخر');
    expect(ref.close).toHaveBeenCalledWith('rejected');
  });

  it('edits a product without its fixed fields', async () => {
    const { gateway, ref } = setup({}, { units: [PIECE], categories: [], product: PEN });
    const fixture = await render(ProductDialog);
    expect(textOf(fixture)).not.toContain('وحدة القياس الأساسية');
    submit(fixture);
    await fixture.whenStable();
    expect(gateway.updateProduct).toHaveBeenCalledWith('p1', {
      nameAr: 'قلم أزرق',
      nameEn: 'Blue pen',
      categoryId: 'c2',
      description: null,
      aliases: ['بيك'],
    });
    expect(ref.close).toHaveBeenCalledWith(true);
  });

  it('warns about similar names after the user stops typing', async () => {
    const { gateway } = setup();
    const fixture = await render(SimilarProducts, { name: 'قلم' });
    expect(gateway.similarProducts).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(gateway.similarProducts).toHaveBeenCalledWith('قلم', null));
    await fixture.whenStable();
    expect(textOf(fixture)).toContain('PEN-01');
  });

  it('never offers a category or its branches as its own parent', async () => {
    setup({}, { categories: [STATIONERY, CLEANING, PENS], category: STATIONERY });
    const dialog = (await render(CategoryDialog)).componentInstance as unknown as {
      parentOptions: readonly { value: string }[];
    };
    expect(dialog.parentOptions.map((option) => option.value)).toEqual(['c3']);
  });

  it('keeps a sent request and retries only the files that failed', async () => {
    const createRequest = vi.fn(() => of('r9'));
    const uploadAttachment = vi
      .fn<(owner: string, id: string, file: File) => Observable<string>>()
      .mockReturnValueOnce(of('f1'))
      .mockReturnValueOnce(throwError(() => new Error('offline')))
      .mockReturnValue(of('f2'));
    const { ref } = setup({ createRequest, uploadAttachment }, { units: [PIECE], categories: [] });
    const fixture = await render(ProductRequestDialog);
    const dialog = fixture.componentInstance as unknown as {
      form: () => { value: { update(change: (value: object) => object): void } };
      files: { set(items: readonly UploadItem[]): void };
    };
    dialog
      .form()
      .value.update((value) => ({ ...value, name: 'سبورة', unitId: 'u1', reason: 'قاعة' }));
    dialog.files.set(
      ['a.png', 'b.png'].map((name) => ({
        id: name,
        file: new File(['x'], name),
        status: 'ready',
        percent: 0,
      })),
    );
    submit(fixture);
    await vi.waitFor(() => expect(uploadAttachment).toHaveBeenCalledTimes(2));
    await fixture.whenStable();
    expect(ref.close).not.toHaveBeenCalled();
    expect(textOf(fixture)).toContain('بعض الملفات لم تُرفع');

    submit(fixture);
    await vi.waitFor(() => expect(ref.close).toHaveBeenCalledWith(true));
    expect(createRequest).toHaveBeenCalledTimes(1);
    expect(uploadAttachment.mock.calls.map(([, , file]) => file.name)).toEqual([
      'a.png',
      'b.png',
      'b.png',
    ]);
  });

  it('checks an import file first and saves it only after the user confirms', async () => {
    const importProducts = vi.fn((_file: File, commit: boolean) =>
      of({
        validCount: 1,
        rejectedCount: 1,
        importedCount: commit ? 1 : 0,
        rows: [
          { rowNumber: 2, code: 'A', nameAr: 'أ', nameEn: 'a', errors: [], warnings: [] },
          {
            rowNumber: 3,
            code: 'B',
            nameAr: 'ب',
            nameEn: 'b',
            errors: ['UnknownUnit'],
            warnings: [],
          },
        ],
      }),
    );
    const { ref } = setup({ importProducts }, { units: [PIECE] });
    const fixture = await render(ProductImportDialog);
    const file = new File(['code'], 'products.csv');
    (
      fixture.componentInstance as unknown as { onFiles(items: readonly UploadItem[]): void }
    ).onFiles([{ id: '1', file, status: 'ready', percent: 0 }]);
    await fixture.whenStable();
    expect(importProducts).toHaveBeenCalledExactlyOnceWith(file, false);
    expect(textOf(fixture)).toContain('كود الوحدة غير موجود');
    buttonOf(fixture, 'استيراد (1)')?.click();
    await fixture.whenStable();
    expect(importProducts).toHaveBeenLastCalledWith(file, true);
    expect(ref.close).toHaveBeenCalledWith(1);
  });

  it('refuses a reorder point below the minimum', async () => {
    const limit = {
      warehouseId: 'w1',
      warehouseCode: 'WH1',
      minimum: 10,
      reorderPoint: 5,
      maximum: 100,
    };
    const { gateway } = setup(
      {},
      { productId: 'p1', limit, warehouses: [{ id: 'w1', code: 'WH1', name: 'الرئيسي' }] },
    );
    const fixture = await render(WarehouseLimitDialog);
    submit(fixture);
    await fixture.whenStable();
    expect(textOf(fixture)).toContain('لا تقل عن الحد الأدنى');
    expect(gateway.setWarehouseLimit).not.toHaveBeenCalled();
  });
});
