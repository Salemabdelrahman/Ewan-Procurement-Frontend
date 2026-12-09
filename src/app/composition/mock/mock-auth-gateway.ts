import { Injectable } from '@angular/core';
import { AuthGateway, Credentials, LoginResult } from '@core/auth/auth-gateway';
import { Session } from '@core/auth/session.model';
import { AppError } from '@core/errors/app-error';
import { uuid } from '@shared/utils/uuid';
import { delay, mergeMap, Observable, of, throwError } from 'rxjs';

const PASSWORD = 'Demo@1234';
const OTP = '1234';

/**
 * Development only: excluded from production builds. Users (password `Demo@1234`):
 *   demo     signs in directly
 *   otp      asks for a code (1234)
 *   newuser  must change the password
 */
@Injectable()
export class MockAuthGateway extends AuthGateway {
  override login({ userName, password }: Credentials): Observable<LoginResult> {
    const name = userName.trim().toLowerCase();
    if (password !== PASSWORD || !['demo', 'otp', 'newuser'].includes(name)) {
      return this.fail('INVALID_CREDENTIALS');
    }
    if (name === 'otp') {
      return this.reply({
        kind: 'otp-required',
        challengeId: uuid(),
        maskedPhone: '05******89',
        codeLength: OTP.length,
      });
    }
    return name === 'newuser'
      ? this.reply({ kind: 'password-change-required', challengeId: uuid() })
      : this.reply({ kind: 'authenticated', session: this.session() });
  }

  override verifyOtp(_challengeId: string, code: string): Observable<LoginResult> {
    return code === OTP
      ? this.reply({ kind: 'authenticated', session: this.session() })
      : this.fail('INVALID_OTP');
  }

  override resendOtp(): Observable<void> {
    return this.reply(undefined);
  }

  override changeInitialPassword(): Observable<LoginResult> {
    return this.reply({ kind: 'authenticated', session: this.session() });
  }

  override requestPasswordReset(): Observable<void> {
    return this.reply(undefined);
  }

  override refresh(): Observable<Session> {
    return this.reply(this.session());
  }

  override logout(): Observable<void> {
    return this.reply(undefined);
  }

  private session(): Session {
    return {
      accessToken: `mock-${uuid()}`,
      refreshToken: `mock-${uuid()}`,
      user: {
        id: 'mock-user',
        userName: 'demo',
        nameAr: 'مستخدم تجريبي',
        nameEn: 'Demo User',
        permissions: [
          'requisitions.create',
          'requisitions.approve',
          'admin.workflows',
          'admin.organization',
          'admin.companyAccess',
        ],
      },
    };
  }

  private reply<T>(value: T): Observable<T> {
    return of(value).pipe(delay(600));
  }

  private fail(code: string): Observable<never> {
    return of(null).pipe(
      delay(600),
      mergeMap(() => throwError(() => new AppError({ kind: 'business', status: 422, code }))),
    );
  }
}
