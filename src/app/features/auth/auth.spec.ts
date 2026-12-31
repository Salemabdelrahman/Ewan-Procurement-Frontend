import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthGateway, LoginResult } from '@core/auth/auth-gateway';
import { SessionStore } from '@core/auth/session-store';
import { AppError } from '@core/errors/app-error';
import { Observable, of, throwError } from 'rxjs';
import { provideTesting } from '../../../testing/provide-testing';
import { AUTH_ROUTES } from './auth.routes';

@Component({ template: 'inside' })
class Inside {}

const AUTHENTICATED: LoginResult = {
  kind: 'authenticated',
  session: {
    accessToken: 't',
    refreshToken: null,
    user: { id: '1', userName: 'u', nameAr: 'a', nameEn: 'a', permissions: [] },
  },
};

describe('Login', () => {
  let gateway: Record<'login' | 'verifyOtp' | 'changeInitialPassword', ReturnType<typeof vi.fn>>;
  let harness: RouterTestingHarness;

  const page = () => harness.routeNativeElement!;
  const text = () => page().textContent ?? '';
  const type = (selector: string, value: string) => {
    const input = page().querySelector<HTMLInputElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };
  const submit = async () => {
    page()
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { cancelable: true }));
    await harness.fixture.whenStable();
    harness.detectChanges();
  };
  const signIn = async (reply: Observable<LoginResult>) => {
    gateway.login.mockReturnValue(reply);
    type('input[type=text]', ' ali ');
    type('input[type=password]', 'secret');
    await submit();
  };

  // The pages are lazy chunks; load them first so a slow machine does not fail the first test.
  beforeAll(
    () =>
      Promise.all([
        import('./presentation/login-page/login-page'),
        import('./presentation/verify-page/verify-page'),
        import('./presentation/new-password-page/new-password-page'),
      ]),
    60_000,
  );

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    gateway = { login: vi.fn(), verifyOtp: vi.fn(), changeInitialPassword: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        ...provideTesting('en', [...AUTH_ROUTES, { path: '**', component: Inside }]),
        { provide: AuthGateway, useValue: gateway },
      ],
    });
    harness = await RouterTestingHarness.create('/login?returnUrl=%2Frequisitions');
    await harness.fixture.whenStable();
  });

  it('asks for both fields and does not call the server', async () => {
    await submit();
    expect(page().querySelectorAll('[role=alert]')).toHaveLength(2);
    expect(text()).toContain('This field is required');
    expect(gateway.login).not.toHaveBeenCalled();
  });

  it('signs in and returns to the requested page', async () => {
    await signIn(of(AUTHENTICATED));
    expect(gateway.login).toHaveBeenCalledWith({
      userName: 'ali',
      password: 'secret',
      rememberMe: false,
    });
    expect(TestBed.inject(SessionStore).isAuthenticated()).toBe(true);
    expect(TestBed.inject(Router).url).toBe('/requisitions');
  });

  it('explains a wrong password and stays on the page', async () => {
    const error = new AppError({ kind: 'business', code: 'INVALID_CREDENTIALS' });
    await signIn(throwError(() => error));
    expect(text()).toContain('The username or password is not correct.');
    expect(TestBed.inject(Router).url).toContain('/login');
  });

  it('continues with the code when the server asks for it', async () => {
    await signIn(
      of({ kind: 'otp-required', challengeId: 'c', maskedPhone: '05****89', codeLength: 4 }),
    );
    expect(TestBed.inject(Router).url).toBe('/login/verify');
    expect(text()).toContain('05****89');

    gateway.verifyOtp.mockReturnValue(of(AUTHENTICATED));
    type('input', '1234');
    await harness.fixture.whenStable();
    expect(gateway.verifyOtp).toHaveBeenCalledWith('c', '1234', false);
    expect(TestBed.inject(Router).url).toBe('/requisitions');
  });

  it('checks the password rules when a new password is required', async () => {
    await signIn(of({ kind: 'password-change-required', challengeId: 'c' }));
    const [password, confirm] = page().querySelectorAll<HTMLInputElement>('input');
    const fill = (input: HTMLInputElement, value: string) => {
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    fill(password, 'weak');
    fill(confirm, 'other');
    await submit();
    expect(text()).toContain('The password does not meet the rules');
    expect(text()).toContain('The passwords do not match');

    gateway.changeInitialPassword.mockReturnValue(of(AUTHENTICATED));
    fill(password, 'Strong123');
    fill(confirm, 'Strong123');
    await submit();
    expect(gateway.changeInitialPassword).toHaveBeenCalledWith('c', 'Strong123');
  });

  it('does not open a later step directly', async () => {
    await harness.navigateByUrl('/login/verify');
    expect(TestBed.inject(Router).url).toBe('/login');
  });
});
