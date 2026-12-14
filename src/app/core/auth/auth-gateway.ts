import { Observable } from 'rxjs';
import { Session } from './session.model';

export interface Credentials {
  readonly userName: string;
  readonly password: string;
  readonly rememberMe?: boolean;
}

/** What the server wants next after a login step. */
export type LoginResult =
  | { readonly kind: 'authenticated'; readonly session: Session }
  | {
      readonly kind: 'otp-required';
      readonly challengeId: string;
      readonly maskedPhone: string;
      readonly codeLength: number;
    }
  | { readonly kind: 'password-change-required'; readonly challengeId: string };

/**
 * Port to the identity provider. The application depends on this class only;
 * `src/app/composition/gateways*.ts` decides which implementation is used.
 */
export abstract class AuthGateway {
  abstract login(credentials: Credentials): Observable<LoginResult>;
  abstract verifyOtp(
    challengeId: string,
    code: string,
    rememberMe?: boolean,
  ): Observable<LoginResult>;
  abstract resendOtp(challengeId: string): Observable<string>;
  abstract changeInitialPassword(challengeId: string, newPassword: string): Observable<LoginResult>;
  abstract requestPasswordReset(userName: string): Observable<void>;
  abstract refresh(refreshToken: string): Observable<Session>;
  abstract logout(): Observable<void>;
}
