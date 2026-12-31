import { HttpClient, HttpContext, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { AuthGateway, Credentials, LoginResult } from '@core/auth/auth-gateway';
import { Session } from '@core/auth/session.model';
import { SECURITY_API_URL } from '@core/config/security-api-url.token';
import { AppError } from '@core/errors/app-error';
import { HANDLE_ERROR_LOCALLY, SKIP_AUTH } from '@core/http/http-context';
import { LegacyResult, unwrapLegacyResult } from '@core/http/legacy-result';
import { map, Observable, of, switchMap, throwError } from 'rxjs';
import { AuthUserDto, LoginRequestDto, TokenResultDto, ValidateOtpRequestDto } from './auth.dto';

const APPLICATION_ID = 'RMS-ERP-APP';
const OTP_CODE_LENGTH = 4;
@Injectable()
export class AuthApiGateway extends AuthGateway {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${inject(SECURITY_API_URL).replace(/\/+$/, '')}/Auth`;

  override login(credentials: Credentials): Observable<LoginResult> {
    const body: LoginRequestDto = {
      userName: credentials.userName,
      password: credentials.password,
      rememberMe: credentials.rememberMe ?? false,
      applicationId: APPLICATION_ID,
    };

    return this.http
      .post<LegacyResult<TokenResultDto>>(`${this.baseUrl}/Login`, body, {
        context: anonymousLocalContext(),
      })
      .pipe(
        unwrapLegacyResult(),
        switchMap((result) => this.handleTokenResult(result)),
      );
  }

  override verifyOtp(
    challengeId: string,
    code: string,
    rememberMe = false,
  ): Observable<LoginResult> {
    const body: ValidateOtpRequestDto = { code, rememberMe };

    return this.http
      .post<LegacyResult<TokenResultDto>>(`${this.baseUrl}/ValidateVerificationCode`, body, {
        context: anonymousLocalContext(),
        headers: bearerHeader(challengeId),
      })
      .pipe(
        unwrapLegacyResult(),
        switchMap((result) => this.handleTokenResult(result)),
      );
  }

  override resendOtp(challengeId: string): Observable<string> {
    return this.http
      .post<LegacyResult<TokenResultDto>>(
        `${this.baseUrl}/SendVerificationCode`,
        {},
        {
          context: anonymousLocalContext(),
          headers: bearerHeader(challengeId),
        },
      )
      .pipe(
        unwrapLegacyResult(),
        map((result) => result.token),
      );
  }

  override changeInitialPassword(): Observable<LoginResult> {
    return throwError(
      () =>
        new AppError({
          kind: 'unavailable',
          code: 'DEPENDENCY_UNAVAILABLE',
          detail: 'Initial password change endpoint is not aligned with the pre-login flow yet.',
        }),
    );
  }

  override requestPasswordReset(): Observable<void> {
    return throwError(
      () =>
        new AppError({
          kind: 'unavailable',
          code: 'DEPENDENCY_UNAVAILABLE',
          detail: 'Password reset endpoint is not available in SecurityController yet.',
        }),
    );
  }

  override refresh(): Observable<Session> {
    return throwError(() => new AppError({ kind: 'unauthenticated', status: 401 }));
  }

  override logout(): Observable<void> {
    return of(undefined);
  }

  private handleTokenResult(result: TokenResultDto): Observable<LoginResult> {
    if (result.requiresVerification) {
      return of({
        kind: 'otp-required',
        challengeId: result.token,
        maskedPhone: maskPhone(phoneFromToken(result.token)),
        codeLength: OTP_CODE_LENGTH,
      });
    }

    return this.fetchAuthUser(result.token).pipe(
      map((user) => ({
        kind: 'authenticated',
        session: toSession(result.token, user),
      })),
    );
  }

  private fetchAuthUser(accessToken: string): Observable<AuthUserDto> {
    return this.http
      .get<LegacyResult<AuthUserDto>>(`${this.baseUrl}/GetAuthUser`, {
        context: anonymousLocalContext(),
        headers: bearerHeader(accessToken),
      })
      .pipe(unwrapLegacyResult());
  }
}

function anonymousLocalContext(): HttpContext {
  return new HttpContext().set(SKIP_AUTH, true).set(HANDLE_ERROR_LOCALLY, true);
}

function bearerHeader(token: string): HttpHeaders {
  return new HttpHeaders({ Authorization: `Bearer ${token}` });
}

function toSession(accessToken: string, dto: AuthUserDto): Session {
  return {
    accessToken,
    refreshToken: null,
    user: {
      id: String(dto.id),
      userName: dto.userName,
      nameAr: dto.arabicFullName,
      nameEn: dto.englishFullName,
      jobTitle: dto.roleName,
      permissions: dto.currentPermission ?? [],
    },
  };
}

function phoneFromToken(token: string): string {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const claims: unknown = JSON.parse(atob(payload));
    return typeof claims === 'object' && claims !== null && 'phoneNumber' in claims
      ? String(claims.phoneNumber)
      : '';
  } catch {
    return '';
  }
}

function maskPhone(phone: string): string {
  return phone.length > 4 ? `••••${phone.slice(-4)}` : phone;
}
