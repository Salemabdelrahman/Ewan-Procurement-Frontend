import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';

export const FINANCE_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('finance')],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'nav.finance',
        loadComponent: () =>
          import('./presentation/finance-page/finance-page').then((m) => m.FinancePage),
      },
      {
        path: 'invoices/:id',
        title: 'nav.finance',
        loadComponent: () =>
          import('./presentation/invoice-details-page/invoice-details-page').then(
            (m) => m.InvoiceDetailsPage,
          ),
      },
    ],
  },
];
