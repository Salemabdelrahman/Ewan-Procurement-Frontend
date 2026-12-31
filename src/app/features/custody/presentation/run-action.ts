import { signal } from '@angular/core';
import { ToastService } from '@shared/ui/toast/toast-service';
import { firstValueFrom, Observable } from 'rxjs';
import { notifyFailure } from './notify-failure';

export function actionRunner(toast: ToastService, reload: () => void) {
  const busy = signal(false);
  return {
    busy: busy.asReadonly(),
    async run(action: Observable<void>, message: string): Promise<void> {
      busy.set(true);
      try {
        await firstValueFrom(action);
        toast.success(message);
      } catch (error) {
        notifyFailure(toast, error);
      } finally {
        busy.set(false);
        reload();
      }
    },
  };
}
