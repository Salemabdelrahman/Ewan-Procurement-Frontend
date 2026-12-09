import { inject, Injectable } from '@angular/core';
import { ToastService } from '@shared/ui/toast/toast-service';
import { AppError } from './app-error';

@Injectable({ providedIn: 'root' })
export class ErrorNotifier {
  private readonly toasts = inject(ToastService);

  notify(error: AppError): void {
    this.toasts.show({ tone: 'danger', text: error.detail, key: error.messageKey });
  }
}
