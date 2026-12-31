import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';

export const REPORTS_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('reports')],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'nav.reporting',
        loadComponent: () =>
          import('./presentation/reports-page/reports-page').then((m) => m.ReportsPage),
      },
    ],
  },
];
