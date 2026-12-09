import { Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { LoginFlow } from '../../application/login-flow';

@Component({
  selector: 'app-auth-error',
  imports: [Alert, TranslocoPipe],
  templateUrl: './auth-error.html',
})
export class AuthError {
  protected readonly flow = inject(LoginFlow);
}
