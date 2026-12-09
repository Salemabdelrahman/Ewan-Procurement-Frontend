import { inject } from '@angular/core';
import { uuid } from '@shared/utils/uuid';
import { SessionStore } from '../../auth/session-store';
import { LanguageService } from '../../i18n/language-service';
import { IDEMPOTENCY_KEY, SKIP_AUTH } from '../http-context';
import { forApi } from './api-scope';

/** Lets support follow one user action through the API logs. */
export const correlationInterceptor = forApi((request, next) =>
  next(
    request.headers.has('X-Correlation-Id')
      ? request
      : request.clone({ setHeaders: { 'X-Correlation-Id': uuid() } }),
  ),
);

export const languageInterceptor = forApi((request, next) =>
  next(request.clone({ setHeaders: { 'Accept-Language': inject(LanguageService).current() } })),
);

export const authTokenInterceptor = forApi((request, next) => {
  const token = inject(SessionStore).accessToken();
  return next(
    token && !request.context.get(SKIP_AUTH)
      ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : request,
  );
});

export const idempotencyInterceptor = forApi((request, next) => {
  const key = request.context.get(IDEMPOTENCY_KEY);
  return next(key ? request.clone({ setHeaders: { 'Idempotency-Key': key } }) : request);
});
