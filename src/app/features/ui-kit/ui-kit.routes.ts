import { Routes } from '@angular/router';

/** Development only. Every shared component in its main states, in both languages. */
export const UI_KIT_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./ui-kit-page/ui-kit-page').then((m) => m.UiKitPage),
  },
];
