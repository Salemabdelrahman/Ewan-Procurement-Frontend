import { provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
import { EnvironmentProviders } from '@angular/core';
import { errorInterceptor } from './interceptors/error-interceptor';
import {
  authTokenInterceptor,
  correlationInterceptor,
  idempotencyInterceptor,
  languageInterceptor,
} from './interceptors/header-interceptors';
import { loadingInterceptor } from './interceptors/loading-interceptor';
import { retryInterceptor } from './interceptors/retry-interceptor';
import { unauthorizedInterceptor } from './interceptors/unauthorized-interceptor';

/** Order matters: the first interceptor is the outermost. */
export function provideHttp(): EnvironmentProviders {
  return provideHttpClient(
    // XHR, because the Fetch API cannot report upload progress.
    withXhr(),
    withInterceptors([
      loadingInterceptor,
      errorInterceptor,
      correlationInterceptor,
      languageInterceptor,
      idempotencyInterceptor,
      unauthorizedInterceptor,
      retryInterceptor,
      authTokenInterceptor,
    ]),
  );
}
