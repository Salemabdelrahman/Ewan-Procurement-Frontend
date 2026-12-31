import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';

export const PROCUREMENT_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('procurement')],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'nav.procurement',
        loadComponent: () =>
          import('./presentation/procurement-page/procurement-page').then((m) => m.ProcurementPage),
      },
      {
        path: 'rfqs/:id',
        title: 'nav.procurement',
        loadComponent: () =>
          import('./presentation/rfq-details-page/rfq-details-page').then((m) => m.RfqDetailsPage),
      },
      {
        path: 'orders/:id',
        title: 'nav.procurement',
        loadComponent: () =>
          import('./presentation/order-details-page/order-details-page').then(
            (m) => m.OrderDetailsPage,
          ),
      },
    ],
  },
];
