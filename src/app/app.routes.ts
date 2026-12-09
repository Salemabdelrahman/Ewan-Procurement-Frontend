import { Routes } from '@angular/router';
import { authGuard } from '@core/auth/guards';
import { DEV_ROUTES } from './composition/dev-routes';
import { MODULE_ROUTES } from './composition/module-routes';

const loadStatusPage = () => import('@shared/ui/status-page/status-page').then((m) => m.StatusPage);

export const routes: Routes = [
  ...DEV_ROUTES,
  // First, because the auth layout below also has an empty path and would match "/".
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: '',
    loadComponent: () => import('@layouts/auth-layout/auth-layout').then((m) => m.AuthLayout),
    loadChildren: () => import('@features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  {
    path: '',
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    loadComponent: () => import('@layouts/main-layout/main-layout').then((m) => m.MainLayout),
    children: [
      {
        path: 'dashboard',
        title: 'nav.dashboard',
        loadChildren: () =>
          import('@features/dashboard/dashboard.routes').then((m) => m.DASHBOARD_ROUTES),
      },
      ...MODULE_ROUTES,
      {
        path: 'forbidden',
        title: 'pages.forbidden.title',
        loadComponent: loadStatusPage,
        data: {
          icon: 'forbidden',
          titleKey: 'pages.forbidden.title',
          messageKey: 'pages.forbidden.message',
        },
      },
      {
        path: 'error',
        title: 'pages.error.title',
        loadComponent: loadStatusPage,
        data: {
          icon: 'server-error',
          titleKey: 'pages.error.title',
          messageKey: 'pages.error.message',
        },
      },
      {
        path: '**',
        title: 'pages.notFound.title',
        loadComponent: loadStatusPage,
        data: { titleKey: 'pages.notFound.title', messageKey: 'pages.notFound.message' },
      },
    ],
  },
];
