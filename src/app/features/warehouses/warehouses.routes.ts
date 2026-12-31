import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';

export const WAREHOUSE_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('warehouses')],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'nav.warehouses',
        loadComponent: () =>
          import('./presentation/components/warehouses-page/warehouses-page').then(
            (m) => m.WarehousesPage,
          ),
      },
      {
        path: ':id',
        title: 'nav.warehouseDetails',
        loadComponent: () =>
          import('./presentation/components/warehouse-details-page/warehouse-details-page').then(
            (m) => m.WarehouseDetailsPage,
          ),
      },
    ],
  },
];
