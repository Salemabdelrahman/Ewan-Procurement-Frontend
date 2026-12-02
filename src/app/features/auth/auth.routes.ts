import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';
import { guestGuard } from '@core/auth/guards';
import { challengeGuard, LoginFlow } from './application/login-flow';

/** Routes owned by the auth feature. Mounted under the auth layout in app.routes.ts. */
export const AUTH_ROUTES: Routes = [
  {
    path: '',
    canActivateChild: [guestGuard],
    providers: [LoginFlow, provideTranslocoScope('auth')],
    children: [
      {
        path: 'login',
        title: 'common.titles.login',
        loadComponent: () =>
          import('./presentation/login-page/login-page').then((m) => m.LoginPage),
      },
      {
        path: 'login/verify',
        title: 'common.titles.login',
        canActivate: [challengeGuard('otp-required')],
        loadComponent: () =>
          import('./presentation/verify-page/verify-page').then((m) => m.VerifyPage),
      },
      {
        path: 'login/new-password',
        title: 'common.titles.login',
        canActivate: [challengeGuard('password-change-required')],
        loadComponent: () =>
          import('./presentation/new-password-page/new-password-page').then(
            (m) => m.NewPasswordPage,
          ),
      },
      {
        path: 'forgot-password',
        title: 'common.titles.forgotPassword',
        loadComponent: () =>
          import('./presentation/forgot-password-page/forgot-password-page').then(
            (m) => m.ForgotPasswordPage,
          ),
      },
    ],
  },
];
