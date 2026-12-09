import { HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { SessionService } from '../../auth/session-service';
import { SKIP_AUTH } from '../http-context';
import { forApi } from './api-scope';

/** On 401: refresh the token once and repeat the request, otherwise end the session. */
export const unauthorizedInterceptor = forApi((request, next) => {
  if (request.context.get(SKIP_AUTH)) {
    return next(request);
  }
  const session = inject(SessionService);
  return next(request).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
        return throwError(() => error);
      }
      return session.refresh().pipe(
        catchError(() => {
          session.expire();
          return throwError(() => error);
        }),
        switchMap(() => next(request)),
      );
    }),
  );
});
