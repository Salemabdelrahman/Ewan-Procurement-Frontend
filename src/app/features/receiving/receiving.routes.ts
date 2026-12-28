import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';

export const RECEIVING_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('receiving')],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'nav.receiving',
        loadComponent: () =>
          import('./presentation/receiving-page/receiving-page').then((m) => m.ReceivingPage),
      },
      {
        path: 'receipts/:id',
        title: 'nav.receiving',
        loadComponent: () =>
          import('./presentation/receipt-details-page/receipt-details-page').then(
            (m) => m.ReceiptDetailsPage,
          ),
      },
    ],
  },
];
