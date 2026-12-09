import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, required, validate } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '@shared/ui/button/button';
import { PasswordInput } from '@shared/ui/forms/password-input/password-input';
import { Icon } from '@shared/ui/icon/icon';
import { LoginFlow } from '../../application/login-flow';
import { meetsPasswordPolicy, PASSWORD_RULES } from '../../domain/password-policy';
import { AuthError } from '../auth-error/auth-error';

@Component({
  selector: 'app-new-password-page',
  imports: [AuthError, Button, FormField, FormRoot, Icon, PasswordInput, RouterLink, TranslocoPipe],
  templateUrl: './new-password-page.html',
  styleUrl: '../styles/auth-page.scss',
})
export class NewPasswordPage {
  protected readonly flow = inject(LoginFlow);

  protected readonly form = form(
    signal({ password: '', confirm: '' }),
    (path) => {
      required(path.password);
      validate(path.password, ({ value }) =>
        value() && !meetsPasswordPolicy(value()) ? { kind: 'passwordPolicy' } : undefined,
      );
      required(path.confirm);
      validate(path.confirm, ({ value, valueOf }) =>
        value() && value() !== valueOf(path.password) ? { kind: 'passwordMismatch' } : undefined,
      );
    },
    {
      submission: {
        action: async (field) => {
          await this.flow.setNewPassword(field.password().value());
          return undefined;
        },
      },
    },
  );

  protected readonly rules = computed(() => {
    const password = this.form.password().value();
    return PASSWORD_RULES.map(({ key, test }) => ({ key, ok: test(password) }));
  });
}
