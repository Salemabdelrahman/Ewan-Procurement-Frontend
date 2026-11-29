import { Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { LoginFlow } from '../application/login-flow';

@Component({
  selector: 'app-auth-error',
  imports: [Alert, TranslocoPipe],
  template: `
    @if (flow.error(); as error) {
      <app-alert tone="danger">{{ error.detail ?? (error.messageKey | transloco) }}</app-alert>
    }
  `,
})
export class AuthError {
  protected readonly flow = inject(LoginFlow);
}
