import { HttpErrorResponse } from '@angular/common/http';
import { retry, throwError, timer } from 'rxjs';
import { forApi } from './api-scope';

const MAX_RETRIES = 2;
const BASE_DELAY_MS = 400;
const TRANSIENT = new Set([0, 502, 503, 504]);

/** Repeats reads after a transient failure. Commands are never repeated automatically. */
export const retryInterceptor = forApi((request, next) =>
  request.method !== 'GET'
    ? next(request)
    : next(request).pipe(
        retry({
          count: MAX_RETRIES,
          delay: (error: unknown, attempt) =>
            error instanceof HttpErrorResponse && TRANSIENT.has(error.status)
              ? timer(BASE_DELAY_MS * 2 ** (attempt - 1))
              : throwError(() => error),
        }),
      ),
);
