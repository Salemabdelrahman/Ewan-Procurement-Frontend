import { Component, computed, DestroyRef, inject, input, OnInit, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconButton } from '../button/icon-button';
import { Icon } from '../icon/icon';
import { IconName } from '../icon/icon-registry';
import { Toast, ToastTone } from './toast-service';

const ICON: Record<ToastTone, IconName> = {
  success: 'success',
  info: 'info',
  warning: 'warning',
  danger: 'error',
};

@Component({
  selector: 'app-toast-card',
  imports: [Icon, IconButton, TranslocoPipe],
  template: `
    <app-icon class="icon" [name]="icon()" [size]="20" />
    <p class="text">
      {{ toast().text ?? (toast().key ?? '' | transloco: toast().params) }}
    </p>
    <button
      appIconButton
      icon="close"
      [iconSize]="16"
      [label]="'common.close' | transloco"
      (click)="dismissed.emit()"
    ></button>
  `,
  styles: `
    :host {
      --accent: var(--color-info-accent);

      display: flex;
      align-items: flex-start;
      gap: var(--space-3);
      padding: var(--space-3);
      border-inline-start: 4px solid var(--accent);
      border-radius: var(--radius-md);
      background: var(--color-surface);
      box-shadow: var(--shadow-lg);
      animation: toast-in var(--duration-base) var(--ease-out);
    }

    :host(.success) {
      --accent: var(--color-success-accent);
    }

    :host(.warning) {
      --accent: var(--color-warning-accent);
    }

    :host(.danger) {
      --accent: var(--color-danger-accent);
    }

    .icon {
      margin-block-start: 0.375rem;
      color: var(--accent);
    }

    .text {
      flex: 1;
      padding-block: 0.35rem;
      overflow-wrap: anywhere;
    }

    @keyframes toast-in {
      from {
        opacity: 0;
        transform: translateY(-0.5rem);
      }
    }
  `,
  host: {
    '[class]': 'toast().tone',
    '[attr.role]': 'toast().tone === "danger" ? "alert" : "status"',
    '(mouseenter)': 'pause()',
    '(mouseleave)': 'resume()',
    '(focusin)': 'pause()',
    '(focusout)': 'resume()',
  },
})
export class ToastCard implements OnInit {
  readonly toast = input.required<Toast>();
  readonly dismissed = output();

  protected readonly icon = computed(() => ICON[this.toast().tone]);
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.pause());
  }

  ngOnInit(): void {
    this.resume();
  }

  protected pause(): void {
    clearTimeout(this.timer);
  }

  protected resume(): void {
    this.pause();
    this.timer = setTimeout(() => this.dismissed.emit(), this.toast().duration);
  }
}
