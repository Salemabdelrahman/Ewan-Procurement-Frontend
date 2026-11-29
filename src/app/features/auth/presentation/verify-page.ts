import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, required, submit, validate } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '@shared/ui/button/button';
import { OtpInput } from '@shared/ui/forms/otp-input';
import { ToastService } from '@shared/ui/toast/toast-service';
import { LoginFlow } from '../application/login-flow';
import { AuthError } from './auth-error';

const RESEND_SECONDS = 60;

@Component({
  selector: 'app-verify-page',
  imports: [AuthError, Button, FormField, FormRoot, OtpInput, RouterLink, TranslocoPipe],
  template: `
    <h1>{{ 'auth.verify.title' | transloco }}</h1>
    <p class="intro">
      {{ 'auth.verify.intro' | transloco }} <bdi class="u-ltr">{{ phone() }}</bdi>
    </p>

    <form [formRoot]="form">
      <app-auth-error />
      <app-otp-input
        [label]="'auth.fields.code' | transloco"
        [length]="length()"
        [formField]="form.code"
        (completed)="submitCode()"
      />
      <button appButton type="submit" variant="primary" size="lg" block [loading]="flow.busy()">
        {{ 'common.confirm' | transloco }}
      </button>
      <button
        appButton
        type="button"
        variant="ghost"
        block
        [disabled]="wait() > 0 || flow.busy()"
        (click)="resend()"
      >
        {{
          wait() > 0
            ? ('auth.verify.resendIn' | transloco: { seconds: wait() })
            : ('auth.verify.resend' | transloco)
        }}
      </button>
    </form>
    <a class="back" routerLink="/login">{{ 'auth.backToLogin' | transloco }}</a>
  `,
  styleUrl: './auth-page.scss',
})
export class VerifyPage {
  protected readonly flow = inject(LoginFlow);
  private readonly toasts = inject(ToastService);

  /** Kept after success so the page does not change while it is leaving. */
  private readonly challenge = (() => {
    const challenge = this.flow.challenge();
    return challenge?.kind === 'otp-required' ? challenge : null;
  })();
  protected readonly phone = computed(() => this.challenge?.maskedPhone ?? '');
  protected readonly length = computed(() => this.challenge?.codeLength ?? 4);
  protected readonly wait = signal(RESEND_SECONDS);

  protected readonly form = form(
    signal({ code: '' }),
    (path) => {
      required(path.code);
      validate(path.code, ({ value }) =>
        value() && value().replace(/\s/g, '').length < this.length()
          ? { kind: 'otpIncomplete' }
          : undefined,
      );
    },
    {
      submission: {
        action: async (field) => {
          await this.flow.verify(field.code().value());
          if (this.flow.error()) {
            field().reset({ code: '' });
          }
          return undefined;
        },
      },
    },
  );

  constructor() {
    const interval = setInterval(
      () => this.wait.update((seconds) => Math.max(0, seconds - 1)),
      1000,
    );
    inject(DestroyRef).onDestroy(() => clearInterval(interval));
  }

  protected submitCode(): void {
    void submit(this.form);
  }

  protected async resend(): Promise<void> {
    if (await this.flow.resendCode()) {
      this.wait.set(RESEND_SECONDS);
      this.toasts.success('auth.verify.resent');
    }
  }
}
