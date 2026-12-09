import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';
import { permissionGuard } from '@core/auth/guards';

export const ORGANIZATION_PERMISSION = 'admin.organization';

/** Companies → organization units → organization chart. */
export const ORGANIZATION_ROUTES: Routes = [
  {
    path: '',
    canActivate: [permissionGuard(ORGANIZATION_PERMISSION)],
    providers: [provideTranslocoScope('organization')],
    children: [
      {
        path: '',
        title: 'nav.organization',
        loadComponent: () =>
          import('./presentation/companies-page/companies-page').then((m) => m.CompaniesPage),
      },
      {
        path: ':companyId/units',
        title: 'nav.orgUnits',
        loadComponent: () =>
          import('./presentation/units-page/units-page').then((m) => m.UnitsPage),
      },
      {
        path: ':companyId/chart',
        title: 'nav.orgChart',
        loadComponent: () =>
          import('./presentation/org-chart-page/org-chart-page').then((m) => m.OrgChartPage),
      },
    ],
  },
];
