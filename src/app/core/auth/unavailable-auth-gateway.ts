import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { AppError } from '../errors/app-error';
import { AuthGateway } from './auth-gateway';

/** Used by production builds until the real identity API is connected. Never signs anyone in. */
@Injectable()
export class UnavailableAuthGateway extends AuthGateway {
  override login(): Observable<never> {
    return unavailable();
  }

  override verifyOtp(): Observable<never> {
    return unavailable();
  }

  override resendOtp(): Observable<never> {
    return unavailable();
  }

  override changeInitialPassword(): Observable<never> {
    return unavailable();
  }

  override requestPasswordReset(): Observable<never> {
    return unavailable();
  }

  override refresh(): Observable<never> {
    return unavailable();
  }

  override logout(): Observable<void> {
    return of(undefined);
  }
}

function unavailable(): Observable<never> {
  return throwError(() => new AppError({ kind: 'unavailable', code: 'AUTH_NOT_CONFIGURED' }));
}
