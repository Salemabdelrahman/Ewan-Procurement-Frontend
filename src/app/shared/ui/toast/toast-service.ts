import { Injectable, signal } from '@angular/core';
import { uniqueId } from '@shared/utils/uuid';

export type ToastTone = 'success' | 'info' | 'warning' | 'danger';

export interface Toast {
  readonly id: string;
  readonly tone: ToastTone;
  /** Translation key. Translated while displayed, so it follows a language switch. */
  readonly key?: string;
  readonly params?: Record<string, unknown>;
  /** Text that is already translated (for example a message sent by the API). */
  readonly text?: string;
  readonly duration: number;
}

const DURATION: Record<ToastTone, number> = {
  success: 4000,
  info: 5000,
  warning: 7000,
  danger: 9000,
};
const MAX_VISIBLE = 4;

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly items = signal<readonly Toast[]>([]);
  readonly toasts = this.items.asReadonly();

  success(key: string, params?: Record<string, unknown>): void {
    this.show({ tone: 'success', key, params });
  }

  info(key: string, params?: Record<string, unknown>): void {
    this.show({ tone: 'info', key, params });
  }

  warning(key: string, params?: Record<string, unknown>): void {
    this.show({ tone: 'warning', key, params });
  }

  error(key: string, params?: Record<string, unknown>): void {
    this.show({ tone: 'danger', key, params });
  }

  show(toast: Omit<Toast, 'id' | 'duration'> & { duration?: number }): void {
    const isShown = this.items().some(
      (item) => item.tone === toast.tone && item.key === toast.key && item.text === toast.text,
    );
    if (isShown) {
      return;
    }
    const next: Toast = { duration: DURATION[toast.tone], ...toast, id: uniqueId('toast') };
    this.items.update((items) => [...items, next].slice(-MAX_VISIBLE));
  }

  dismiss(id: string): void {
    this.items.update((items) => items.filter((item) => item.id !== id));
  }
}
