import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';

export const REQUISITION_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('requisition')],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'nav.requisitions',
        loadComponent: () =>
          import('./presentation/requisitions-page/requisitions-page').then(
            (m) => m.RequisitionsPage,
          ),
      },
      {
        path: 'new',
        title: 'nav.requisitions',
        loadComponent: () =>
          import('./presentation/requisition-form-page/requisition-form-page').then(
            (m) => m.RequisitionFormPage,
          ),
      },
      {
        path: ':id',
        title: 'nav.requisitions',
        loadComponent: () =>
          import('./presentation/requisition-details-page/requisition-details-page').then(
            (m) => m.RequisitionDetailsPage,
          ),
      },
      {
        path: ':id/edit',
        title: 'nav.requisitions',
        loadComponent: () =>
          import('./presentation/requisition-form-page/requisition-form-page').then(
            (m) => m.RequisitionFormPage,
          ),
      },
    ],
  },
];
