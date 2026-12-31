import { TestBed } from '@angular/core/testing';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { of, Subject } from 'rxjs';
import { provideTesting } from '../../../testing/provide-testing';
import { AuthGateway } from './auth-gateway';
import { IDLE_TIMEOUT_MS, IdleTimeoutService } from './idle-timeout-service';
import { SessionStore } from './session-store';

describe('IdleTimeoutService', () => {
  const closed = new Subject<boolean | undefined>();
  const close = vi.fn(() => closed.next(undefined));
  const open = vi.fn(() => ({ closed, close }));
  let store: SessionStore;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        ...provideTesting(),
        { provide: IDLE_TIMEOUT_MS, useValue: 120_000 },
        { provide: DialogService, useValue: { open, closeAll: vi.fn() } },
        { provide: AuthGateway, useValue: { logout: () => of(undefined) } },
      ],
    });
    store = TestBed.inject(SessionStore);
    store.start(
      {
        accessToken: 't',
        refreshToken: null,
        user: { id: '1', userName: 'u', nameAr: 'a', nameEn: 'a', permissions: [] },
      },
      false,
    );
    TestBed.inject(IdleTimeoutService).start();
  });

  afterEach(() => vi.useRealTimers());

  it('warns one minute before the end, then signs out', () => {
    vi.advanceTimersByTime(55_000);
    expect(open).not.toHaveBeenCalled();
    vi.advanceTimersByTime(10_000);
    expect(open).toHaveBeenCalledTimes(1);
    expect(store.isAuthenticated()).toBe(true);
    vi.advanceTimersByTime(60_000);
    expect(store.isAuthenticated()).toBe(false);
  });

  it('starts again after activity', () => {
    vi.advanceTimersByTime(50_000);
    document.dispatchEvent(new Event('keydown'));
    vi.advanceTimersByTime(50_000);
    expect(open).not.toHaveBeenCalled();
  });
});
