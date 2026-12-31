import { mapHttpError } from '@core/errors/map-http-error';
import { ToastService } from '@shared/ui/toast/toast-service';

export function notifyFailure(toast: ToastService, error: unknown): void {
  const failure = mapHttpError(error);
  if (failure.detail) {
    toast.show({ tone: 'danger', text: failure.detail });
  } else {
    toast.error(failure.messageKey);
  }
}
