import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';

export const CUSTODY_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('custody')],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'nav.custodyAssets',
        loadComponent: () =>
          import('./presentation/custody-page/custody-page').then((m) => m.CustodyPage),
      },
    ],
  },
];
