import {
  ApplicationConfig,
  ErrorHandler,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { AccessSync } from '@core/auth/access-sync';
import { SessionStore } from '@core/auth/session-store';
import { GlobalErrorHandler } from '@core/errors/global-error-handler';
import { provideHttp } from '@core/http/provide-http';
import { provideI18n } from '@core/i18n/provide-i18n';
import { PermissionChecker } from '@shared/utils/permission-checker';
import { routes } from './app.routes';
import { GATEWAY_PROVIDERS } from './composition/gateways';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
    ),
    provideHttp(),
    provideI18n(),
    ...GATEWAY_PROVIDERS,
    provideAppInitializer(() => inject(AccessSync).load()),
    {
      provide: PermissionChecker,
      useFactory: (): PermissionChecker => {
        const session = inject(SessionStore);
        return { has: (permission) => session.hasPermission(permission) };
      },
    },
  ],
};
