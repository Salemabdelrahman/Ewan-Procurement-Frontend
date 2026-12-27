import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';

export const SUPPLIER_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('suppliers')],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'nav.suppliers',
        loadComponent: () =>
          import('./presentation/components/suppliers-page/suppliers-page').then(
            (m) => m.SuppliersPage,
          ),
      },
      {
        path: 'bank-changes',
        title: 'nav.bankChanges',
        loadComponent: () =>
          import('./presentation/components/bank-changes-page/bank-changes-page').then(
            (m) => m.BankChangesPage,
          ),
      },
      {
        path: 'products',
        title: 'nav.supplierProducts',
        loadComponent: () =>
          import('./presentation/components/supplier-products-page/supplier-products-page').then(
            (m) => m.SupplierProductsPage,
          ),
      },
      {
        path: ':id',
        title: 'nav.supplierDetails',
        loadComponent: () =>
          import('./presentation/components/supplier-details-page/supplier-details-page').then(
            (m) => m.SupplierDetailsPage,
          ),
      },
    ],
  },
];
