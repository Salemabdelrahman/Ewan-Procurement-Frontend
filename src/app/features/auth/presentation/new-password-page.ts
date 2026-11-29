import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, required, validate } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '@shared/ui/button/button';
import { PasswordInput } from '@shared/ui/forms/password-input';
import { Icon } from '@shared/ui/icon/icon';
import { LoginFlow } from '../application/login-flow';
import { meetsPasswordPolicy, PASSWORD_RULES } from '../domain/password-policy';
import { AuthError } from './auth-error';

@Component({
  selector: 'app-new-password-page',
  imports: [AuthError, Button, FormField, FormRoot, Icon, PasswordInput, RouterLink, TranslocoPipe],
  template: `
    <h1>{{ 'auth.newPassword.title' | transloco }}</h1>
    <p class="intro">{{ 'auth.newPassword.intro' | transloco }}</p>

    <form [formRoot]="form">
      <app-auth-error />
      <app-password-input
        autocomplete="new-password"
        [label]="'auth.fields.newPassword' | transloco"
        [formField]="form.password"
      />
      <ul class="rules">
        @for (rule of rules(); track rule.key) {
          <li class="rule" [class.rule--ok]="rule.ok">
            <app-icon [name]="rule.ok ? 'success' : 'minus'" [size]="16" />
            {{ 'auth.rules.' + rule.key | transloco }}
          </li>
        }
      </ul>
      <app-password-input
        autocomplete="new-password"
        [label]="'auth.fields.confirmPassword' | transloco"
        [formField]="form.confirm"
      />
      <button appButton type="submit" variant="primary" size="lg" block [loading]="flow.busy()">
        {{ 'common.save' | transloco }}
      </button>
    </form>
    <a class="back" routerLink="/login">{{ 'auth.backToLogin' | transloco }}</a>
  `,
  styleUrl: './auth-page.scss',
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
