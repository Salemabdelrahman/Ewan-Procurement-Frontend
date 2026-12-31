import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthGateway } from '@core/auth/auth-gateway';
import { SessionStore } from '@core/auth/session-store';
import { ENABLED_RELEASES } from '@core/config/releases';
import { DashboardGateway } from '@features/dashboard/application/dashboard-gateway';
import { of } from 'rxjs';
import { provideTesting } from '../testing/provide-testing';
import { routes } from './app.routes';

describe('Application routes', () => {
  const open = async (url: string) => {
    const harness = await RouterTestingHarness.create(url);
    await harness.fixture.whenStable();
    return TestBed.inject(Router).url;
  };
  const signIn = () =>
    TestBed.inject(SessionStore).start(
      {
        accessToken: 't',
        refreshToken: null,
        user: { id: '1', userName: 'u', nameAr: 'a', nameEn: 'a', permissions: [] },
      },
      false,
    );

  beforeAll(
    () =>
      Promise.all([
        import('@layouts/auth-layout/auth-layout'),
        import('@layouts/main-layout/main-layout'),
        import('@features/auth/presentation/login-page/login-page'),
        import('@features/dashboard/presentation/dashboard-page/dashboard-page'),
      ]),
    60_000,
  );

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    window.matchMedia ??= vi.fn(
      (media: string) =>
        ({
          media,
          matches: false,
          addListener: vi.fn(),
          removeListener: vi.fn(),
        }) as unknown as MediaQueryList,
    );
    TestBed.configureTestingModule({
      providers: [
        ...provideTesting('en', routes),
        { provide: DashboardGateway, useValue: { figures: () => of() } },
        { provide: AuthGateway, useValue: { logout: () => of(undefined) } },
        { provide: ENABLED_RELEASES, useValue: ['R1'] },
      ],
    });
  });

  it('sends a guest from the root to the login page', async () => {
    expect(await open('/')).toBe('/login');
  });

  it('remembers the page a guest asked for', async () => {
    expect(await open('/requisitions')).toBe('/login?returnUrl=%2Frequisitions');
  });

  it('opens the dashboard for a signed-in user', async () => {
    signIn();
    expect(await open('/')).toBe('/dashboard');
  });

  it('keeps a signed-in user away from the login page', async () => {
    signIn();
    expect(await open('/login')).toBe('/dashboard');
  });

  it('shows "not found" for a module whose release is off', async () => {
    TestBed.overrideProvider(ENABLED_RELEASES, { useValue: [] });
    signIn();
    const harness = await RouterTestingHarness.create('/finance');
    await harness.fixture.whenStable();
    expect(harness.fixture.nativeElement.textContent).toContain('Page not found');
  });
});
