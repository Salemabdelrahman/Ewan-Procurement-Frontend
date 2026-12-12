import { inject, Injectable, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthGateway, Credentials, LoginResult } from '@core/auth/auth-gateway';
import { safeReturnUrl } from '@core/auth/return-url';
import { SessionStore } from '@core/auth/session-store';
import { AppError } from '@core/errors/app-error';
import { mapHttpError } from '@core/errors/map-http-error';
import { firstValueFrom, Observable } from 'rxjs';

type Challenge = Exclude<LoginResult, { kind: 'authenticated' }>;

/** State of one login: credentials, then optionally a code and a new password. */
@Injectable()
export class LoginFlow {
  private readonly gateway = inject(AuthGateway);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);

  private readonly state = signal<Challenge | null>(null);
  private readonly failure = signal<AppError | null>(null);
  private readonly working = signal(false);
  private remember = false;
  private returnUrl = '/';

  readonly challenge = this.state.asReadonly();
  readonly error = this.failure.asReadonly();
  readonly busy = this.working.asReadonly();

  /** Called when the login page opens, so an old attempt leaves nothing behind. */
  reset(returnUrl: string | undefined): void {
    this.state.set(null);
    this.failure.set(null);
    this.returnUrl = safeReturnUrl(returnUrl);
  }

  clearError(): void {
    this.failure.set(null);
  }

  async login(credentials: Credentials, remember: boolean): Promise<void> {
    this.remember = remember;
    await this.run(
      this.gateway.login({ ...credentials, rememberMe: remember }),
      (result) => this.advance(result),
    );
  }

  async verify(code: string): Promise<void> {
    const challenge = this.require('otp-required');
    await this.run(this.gateway.verifyOtp(challenge.challengeId, code, this.remember), (result) =>
      this.advance(result),
    );
  }

  /** Resolves with true when a new code was sent. */
  resendCode(): Promise<boolean> {
    return this.run(this.gateway.resendOtp(this.require('otp-required').challengeId));
  }

  async setNewPassword(password: string): Promise<void> {
    const challenge = this.require('password-change-required');
    await this.run(this.gateway.changeInitialPassword(challenge.challengeId, password), (result) =>
      this.advance(result),
    );
  }

  requestPasswordReset(userName: string): Promise<boolean> {
    return this.run(this.gateway.requestPasswordReset(userName));
  }

  private async advance(result: LoginResult): Promise<void> {
    switch (result.kind) {
      case 'authenticated':
        this.state.set(null);
        this.session.start(result.session, this.remember);
        await this.router.navigateByUrl(this.returnUrl);
        break;
      case 'otp-required':
        this.state.set(result);
        await this.router.navigate(['/login/verify']);
        break;
      case 'password-change-required':
        this.state.set(result);
        await this.router.navigate(['/login/new-password']);
        break;
    }
  }

  private require<K extends Challenge['kind']>(kind: K): Extract<Challenge, { kind: K }> {
    const challenge = this.state();
    if (challenge?.kind !== kind) {
      throw new Error(`Login step "${kind}" is not active`);
    }
    return challenge as Extract<Challenge, { kind: K }>;
  }

  private async run<T>(
    request: Observable<T>,
    onSuccess?: (value: T) => Promise<void>,
  ): Promise<boolean> {
    if (this.working()) {
      return false;
    }
    this.working.set(true);
    this.failure.set(null);
    try {
      const value = await firstValueFrom(request);
      await onSuccess?.(value);
      return true;
    } catch (error) {
      this.failure.set(mapHttpError(error));
      return false;
    } finally {
      this.working.set(false);
    }
  }
}

/** A step opened by hand (or after a refresh) goes back to the start. */
export function challengeGuard(kind: Challenge['kind']): CanActivateFn {
  return () =>
    inject(LoginFlow).challenge()?.kind === kind || inject(Router).createUrlTree(['/login']);
}
