import { ErrorHandler, inject, Injectable } from '@angular/core';
import { ToastService } from '@shared/ui/toast/toast-service';
import { AppError } from './app-error';

/** Last resort for programming errors. API errors were already shown by the error interceptor. */
@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly toasts = inject(ToastService);

  handleError(error: unknown): void {
    const cause = unwrap(error);
    console.error(cause);
    if (cause instanceof AppError) {
      return;
    }
    this.toasts.error(isChunkError(cause) ? 'errors.newVersion' : 'errors.unexpected');
  }
}

/** Promise rejections arrive wrapped in an object with a `rejection` property. */
function unwrap(error: unknown): unknown {
  return typeof error === 'object' && error !== null && 'rejection' in error
    ? error.rejection
    : error;
}

/** A lazy file that no longer exists on the server: a new version was deployed. */
function isChunkError(error: unknown): boolean {
  return (
    error instanceof Error &&
    /dynamically imported module|Importing a module script failed/i.test(error.message)
  );
}
