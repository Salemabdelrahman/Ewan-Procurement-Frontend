import { Component, computed, DestroyRef, inject, input, OnInit, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconButton } from '../../button/icon-button/icon-button';
import { Icon } from '../../icon/icon';
import { IconName } from '../../icon/icon-registry';
import { Toast, ToastTone } from '../toast-service';

const ICON: Record<ToastTone, IconName> = {
  success: 'success',
  info: 'info',
  warning: 'warning',
  danger: 'error',
};

@Component({
  selector: 'app-toast-card',
  imports: [Icon, IconButton, TranslocoPipe],
  templateUrl: './toast-card.html',
  styleUrl: './toast-card.scss',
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
