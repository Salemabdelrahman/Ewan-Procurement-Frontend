import { Component, inject } from '@angular/core';
import { ToastCard } from './toast-card';
import { ToastService } from './toast-service';

/** Rendered once in the root component. */
@Component({
  selector: 'app-toast-outlet',
  imports: [ToastCard],
  template: `
    @for (toast of service.toasts(); track toast.id) {
      <app-toast-card [toast]="toast" (dismissed)="service.dismiss(toast.id)" />
    }
  `,
  styles: `
    :host {
      position: fixed;
      z-index: var(--z-toast);
      inset-block-start: var(--space-4);
      inset-inline-end: var(--space-4);
      display: grid;
      width: min(24rem, calc(100vw - 2rem));
      gap: var(--space-2);
    }
  `,
})
export class ToastOutlet {
  protected readonly service = inject(ToastService);
}
