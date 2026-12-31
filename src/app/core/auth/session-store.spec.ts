import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Can } from './can-directive';
import { safeReturnUrl } from './return-url';
import { SessionStore } from './session-store';
import { Session } from './session.model';

const SESSION: Session = {
  accessToken: 't',
  refreshToken: null,
  user: { id: '1', userName: 'u', nameAr: 'a', nameEn: 'a', permissions: ['orders.create'] },
};

@Component({ imports: [Can], template: `<b *appCan="'orders.create'">create</b>` })
class Host {}

describe('SessionStore', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('keeps the session in the tab only, unless the user asked to be remembered', () => {
    const store = TestBed.inject(SessionStore);
    store.start(SESSION, false);
    expect([localStorage.length, sessionStorage.length]).toEqual([0, 1]);
    store.start(SESSION, true);
    expect([localStorage.length, sessionStorage.length]).toEqual([1, 0]);
    store.renew({ ...SESSION, accessToken: 't2' });
    expect([localStorage.length, sessionStorage.length]).toEqual([1, 0]);
    expect(store.accessToken()).toBe('t2');
  });

  it('restores a stored session and ignores a damaged one', () => {
    localStorage.setItem('ewan.procurement.session', JSON.stringify(SESSION));
    expect(TestBed.inject(SessionStore).user()?.id).toBe('1');

    TestBed.resetTestingModule();
    localStorage.setItem('ewan.procurement.session', '{broken');
    expect(TestBed.inject(SessionStore).isAuthenticated()).toBe(false);
  });

  it('shows and hides *appCan content when the session changes', async () => {
    const store = TestBed.inject(SessionStore);
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toBe('');
    store.start(SESSION, false);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toBe('create');
    store.clear();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toBe('');
  });
});

describe('safeReturnUrl', () => {
  it.each([
    ['/requisitions/1?tab=lines', '/requisitions/1?tab=lines'],
    ['//evil.test', '/'],
    ['/\\evil.test', '/'],
    ['https://evil.test', '/'],
    ['', '/'],
    [undefined, '/'],
  ])('%s becomes %s', (value, expected) => {
    expect(safeReturnUrl(value)).toBe(expected);
  });
});

describe('SessionStore access restrictions', () => {
  it('allows purchasing actions until the server denies them', () => {
    const store = TestBed.inject(SessionStore);

    expect(store.hasPermission('PUR-Finance-Approve')).toBe(true);
    store.restrict(['PUR-Finance-Approve']);
    expect(store.hasPermission('PUR-Finance-Approve')).toBe(false);
    expect(store.hasPermission('PUR-Finance-View')).toBe(true);
    expect(store.hasPermission('admin.organization')).toBe(false);
  });
});
