import { Component, inject, input, OnInit, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '@shared/ui/button/button';
import { Checkbox } from '@shared/ui/forms/checkbox/checkbox';
import { PasswordInput } from '@shared/ui/forms/password-input/password-input';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
import { LoginFlow } from '../../application/login-flow';
import { AuthError } from '../auth-error/auth-error';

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
  templateUrl: './login-page.html',
  styleUrl: '../styles/auth-page.scss',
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
