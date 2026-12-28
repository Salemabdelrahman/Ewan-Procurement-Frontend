import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';

export const INVENTORY_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('inventory')],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'nav.inventory',
        loadComponent: () =>
          import('./presentation/components/inventory-page/inventory-page').then(
            (m) => m.InventoryPage,
          ),
      },
    ],
  },
];
