import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { TextInput } from '@shared/ui/forms/text-input';
import { LoginFlow } from '../application/login-flow';
import { AuthError } from './auth-error';

@Component({
  selector: 'app-forgot-password-page',
  imports: [Alert, AuthError, Button, FormField, FormRoot, RouterLink, TextInput, TranslocoPipe],
  template: `
    <h1>{{ 'auth.forgot.title' | transloco }}</h1>
    <p class="intro">{{ 'auth.forgot.intro' | transloco }}</p>

    @if (sent()) {
      <!-- The same answer for every name, so nobody can find out which accounts exist. -->
      <app-alert tone="success">{{ 'auth.forgot.sent' | transloco }}</app-alert>
    } @else {
      <form [formRoot]="form">
        <app-auth-error />
        <app-text-input
          icon="user"
          autocomplete="username"
          ltr
          [label]="'auth.fields.userName' | transloco"
          [formField]="form.userName"
        />
        <button appButton type="submit" variant="primary" size="lg" block [loading]="flow.busy()">
          {{ 'auth.forgot.submit' | transloco }}
        </button>
      </form>
    }
    <a class="back" routerLink="/login">{{ 'auth.backToLogin' | transloco }}</a>
  `,
  styleUrl: './auth-page.scss',
})
export class ForgotPasswordPage {
  protected readonly flow = inject(LoginFlow);
  protected readonly sent = signal(false);

  protected readonly form = form(signal({ userName: '' }), (path) => required(path.userName), {
    submission: {
      action: async (field) => {
        this.sent.set(await this.flow.requestPasswordReset(field.userName().value().trim()));
        return undefined;
      },
    },
  });

  constructor() {
    this.flow.clearError();
  }
}
