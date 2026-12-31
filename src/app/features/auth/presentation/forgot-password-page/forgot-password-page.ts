import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
import { LoginFlow } from '../../application/login-flow';
import { AuthError } from '../auth-error/auth-error';

@Component({
  selector: 'app-forgot-password-page',
  imports: [Alert, AuthError, Button, FormField, FormRoot, RouterLink, TextInput, TranslocoPipe],
  templateUrl: './forgot-password-page.html',
  styleUrl: '../styles/auth-page.scss',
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
