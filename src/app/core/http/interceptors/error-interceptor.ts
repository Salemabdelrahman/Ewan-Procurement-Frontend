import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ErrorNotifier } from '../../errors/error-notifier';
import { mapHttpError } from '../../errors/map-http-error';
import { HANDLE_ERROR_LOCALLY } from '../http-context';
import { forApi } from './api-scope';

/**
 * Every failure leaves as an AppError. Failed commands show a toast; failed reads do not,
 * because the page shows its own error state with a retry button.
 */
export const errorInterceptor = forApi((request, next) => {
  const notifier = inject(ErrorNotifier);
  return next(request).pipe(
    catchError((cause: unknown) => {
      const error = mapHttpError(cause);
      const isRead = request.method === 'GET' || request.method === 'HEAD';
      const isSilent =
        isRead || error.kind === 'unauthenticated' || request.context.get(HANDLE_ERROR_LOCALLY);
      if (!isSilent) {
        notifier.notify(error);
      }
      return throwError(() => error);
    }),
  );
});
