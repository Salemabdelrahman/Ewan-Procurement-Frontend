import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';

export const CATALOG_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('catalog')],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'products' },
      {
        path: 'products',
        title: 'nav.catalog',
        loadComponent: () =>
          import('./presentation/components/products-page/products-page').then(
            (m) => m.ProductsPage,
          ),
      },
      {
        path: 'products/:id',
        title: 'nav.productDetails',
        loadComponent: () =>
          import('./presentation/components/product-details-page/product-details-page').then(
            (m) => m.ProductDetailsPage,
          ),
      },
      {
        path: 'requests',
        title: 'nav.productRequests',
        loadComponent: () =>
          import('./presentation/components/product-requests-page/product-requests-page').then(
            (m) => m.ProductRequestsPage,
          ),
      },
      {
        path: 'categories',
        title: 'nav.productCategories',
        loadComponent: () =>
          import('./presentation/components/categories-page/categories-page').then(
            (m) => m.CategoriesPage,
          ),
      },
      {
        path: 'units',
        title: 'nav.unitsOfMeasure',
        loadComponent: () =>
          import('./presentation/components/units-of-measure-page/units-of-measure-page').then(
            (m) => m.UnitsOfMeasurePage,
          ),
      },
    ],
  },
];
