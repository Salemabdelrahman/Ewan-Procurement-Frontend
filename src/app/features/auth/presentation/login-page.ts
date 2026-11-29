import { Component, inject, input, OnInit, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '@shared/ui/button/button';
import { Checkbox } from '@shared/ui/forms/checkbox';
import { PasswordInput } from '@shared/ui/forms/password-input';
import { TextInput } from '@shared/ui/forms/text-input';
import { LoginFlow } from '../application/login-flow';
import { AuthError } from './auth-error';

@Component({
  selector: 'app-login-page',
  imports: [
    AuthError,
    Button,
    Checkbox,
    FormField,
    FormRoot,
    PasswordInput,
    RouterLink,
    TextInput,
    TranslocoPipe,
  ],
  template: `
    <h1>{{ 'auth.login.title' | transloco }}</h1>
    <p class="intro">{{ 'auth.login.intro' | transloco }}</p>

    <form [formRoot]="form">
      <app-auth-error />
      <app-text-input
        icon="user"
        autocomplete="username"
        ltr
        [label]="'auth.fields.userName' | transloco"
        [formField]="form.userName"
      />
      <app-password-input
        [label]="'auth.fields.password' | transloco"
        [formField]="form.password"
      />
      <div class="row">
        <app-checkbox
          [label]="'auth.fields.rememberMe' | transloco"
          [formField]="form.rememberMe"
        />
        <a routerLink="/forgot-password">{{ 'auth.login.forgot' | transloco }}</a>
      </div>
      <button appButton type="submit" variant="primary" size="lg" block [loading]="flow.busy()">
        {{ 'auth.login.submit' | transloco }}
      </button>
    </form>
  `,
  styleUrl: './auth-page.scss',
})
export class LoginPage implements OnInit {
  /** Query parameter: where to go after login. */
  readonly returnUrl = input<string>();

  protected readonly flow = inject(LoginFlow);
  protected readonly form = form(
    signal({ userName: '', password: '', rememberMe: false }),
    (path) => {
      required(path.userName);
      required(path.password);
    },
    {
      submission: {
        action: async (field) => {
          const { userName, password, rememberMe } = field().value();
          await this.flow.login({ userName: userName.trim(), password }, rememberMe);
          return undefined;
        },
      },
    },
  );

  ngOnInit(): void {
    this.flow.reset(this.returnUrl());
  }
}
