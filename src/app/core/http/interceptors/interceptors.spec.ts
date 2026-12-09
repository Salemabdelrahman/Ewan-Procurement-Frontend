import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ToastService } from '@shared/ui/toast/toast-service';
import { firstValueFrom, Observable, of, Subject, throwError } from 'rxjs';
import { provideTesting } from '../../../../testing/provide-testing';
import { AuthGateway } from '../../auth/auth-gateway';
import { SessionStore } from '../../auth/session-store';
import { Session } from '../../auth/session.model';
import { API_BASE_URL } from '../../config/api-base-url.token';
import { AppError } from '../../errors/app-error';
import { withIdempotencyKey } from '../http-context';
import { LoadingService } from '../loading-service';
import { provideHttp } from '../provide-http';

const API = 'https://api.test/v1';
const session = (token: string, refreshToken: string | null = 'refresh'): Session => ({
  accessToken: token,
  refreshToken,
  user: { id: '1', userName: 'u', nameAr: 'a', nameEn: 'a', permissions: [] },
});

describe('HTTP interceptors', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let store: SessionStore;
  let gateway: { refresh: ReturnType<typeof vi.fn>; logout: () => Observable<void> };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    gateway = { refresh: vi.fn(), logout: () => of(undefined) };
    TestBed.configureTestingModule({
      providers: [
        ...provideTesting(),
        provideHttp(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: API },
        { provide: AuthGateway, useValue: gateway },
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    store = TestBed.inject(SessionStore);
    store.start(session('token-1'), false);
  });

  afterEach(() => {
    backend.verify();
    vi.useRealTimers();
  });

  it('adds token, language and correlation id to API requests', () => {
    http.get(`${API}/items`).subscribe();
    const { headers } = backend.expectOne(`${API}/items`).request;
    expect(headers.get('Authorization')).toBe('Bearer token-1');
    expect(headers.get('Accept-Language')).toBe('ar');
    expect(headers.get('X-Correlation-Id')).toMatch(/^[0-9a-f-]{36}$/);
    expect(headers.has('Idempotency-Key')).toBe(false);
  });

  it.each(['https://other.test/v1/items', 'https://api.test/v10/items', 'i18n/ar.json'])(
    'sends nothing to %s',
    (url) => {
      http.get(url).subscribe();
      expect(backend.expectOne(url).request.headers.keys()).toEqual([]);
    },
  );

  it('sends the idempotency key when the caller asks for it', () => {
    http.post(`${API}/receipts/1/post`, {}, { context: withIdempotencyKey('key-1') }).subscribe();
    const { headers } = backend.expectOne(`${API}/receipts/1/post`).request;
    expect(headers.get('Idempotency-Key')).toBe('key-1');
  });

  it('refreshes once for parallel 401 answers and repeats both requests', () => {
    const refreshed = new Subject<Session>();
    gateway.refresh.mockReturnValue(refreshed);
    const results: unknown[] = [];
    http.get(`${API}/a`).subscribe((value) => results.push(value));
    http.get(`${API}/b`).subscribe((value) => results.push(value));
    backend.expectOne(`${API}/a`).flush(null, { status: 401, statusText: 'x' });
    backend.expectOne(`${API}/b`).flush(null, { status: 401, statusText: 'x' });

    refreshed.next(session('token-2'));
    refreshed.complete();

    const again = [backend.expectOne(`${API}/a`), backend.expectOne(`${API}/b`)];
    again.forEach((request) => {
      expect(request.request.headers.get('Authorization')).toBe('Bearer token-2');
      request.flush('ok');
    });
    expect(gateway.refresh).toHaveBeenCalledTimes(1);
    expect(results).toEqual(['ok', 'ok']);
  });

  it('ends the session when the refresh fails', async () => {
    gateway.refresh.mockReturnValue(throwError(() => new Error('expired')));
    const result = firstValueFrom(http.get(`${API}/a`)).catch((error: unknown) => error);
    backend.expectOne(`${API}/a`).flush(null, { status: 401, statusText: 'x' });
    expect(await result).toMatchObject({ kind: 'unauthenticated' });
    expect(store.isAuthenticated()).toBe(false);
  });

  it('retries reads after a transient failure but never commands', async () => {
    vi.useFakeTimers();
    http.get(`${API}/a`).subscribe();
    backend.expectOne(`${API}/a`).flush(null, { status: 503, statusText: 'x' });
    await vi.advanceTimersByTimeAsync(400);
    backend.expectOne(`${API}/a`).flush('ok');

    http.post(`${API}/a`, {}).subscribe({ error: () => undefined });
    backend.expectOne(`${API}/a`).flush(null, { status: 503, statusText: 'x' });
    await vi.advanceTimersByTimeAsync(5000);
    backend.expectNone(`${API}/a`);
  });

  it('turns failures into AppError and shows a toast for commands only', () => {
    const toasts = TestBed.inject(ToastService);
    let error: unknown;
    const problem = { errorCode: 'INSUFFICIENT_STOCK', detail: 'Only 4 left' };

    http.get(`${API}/a`).subscribe({ error: (value: unknown) => (error = value) });
    backend.expectOne(`${API}/a`).flush(problem, { status: 422, statusText: 'x' });
    expect(error).toBeInstanceOf(AppError);
    expect(error).not.toBeInstanceOf(HttpErrorResponse);
    expect(toasts.toasts()).toHaveLength(0);

    http.post(`${API}/a`, {}).subscribe({ error: () => undefined });
    backend.expectOne(`${API}/a`).flush(problem, { status: 422, statusText: 'x' });
    expect(toasts.toasts()[0]).toMatchObject({ tone: 'danger', text: 'Only 4 left' });
  });

  it('reports loading until the last request ends', () => {
    const loading = TestBed.inject(LoadingService);
    http.get(`${API}/a`).subscribe();
    http.get(`${API}/b`).subscribe();
    expect(loading.isLoading()).toBe(true);
    backend.expectOne(`${API}/a`).flush('ok');
    expect(loading.isLoading()).toBe(true);
    backend.expectOne(`${API}/b`).flush('ok');
    expect(loading.isLoading()).toBe(false);
  });
});
