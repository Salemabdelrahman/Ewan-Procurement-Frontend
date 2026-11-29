import { Routes } from '@angular/router';

/** Live catalogue of every shared component: /dev/ui-kit */
export const DEV_ROUTES: Routes = [
  {
    path: 'dev/ui-kit',
    loadChildren: () => import('@features/ui-kit/ui-kit.routes').then((m) => m.UI_KIT_ROUTES),
  },
];
