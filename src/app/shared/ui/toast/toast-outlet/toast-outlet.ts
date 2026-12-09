import { Component, inject } from '@angular/core';
import { ToastCard } from '../toast-card/toast-card';
import { ToastService } from '../toast-service';

/** Rendered once in the root component. */
@Component({
  selector: 'app-toast-outlet',
  imports: [ToastCard],
  templateUrl: './toast-outlet.html',
  styleUrl: './toast-outlet.scss',
})
export class ToastOutlet {
  protected readonly service = inject(ToastService);
}
