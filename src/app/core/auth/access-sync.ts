import { effect, inject, Injectable } from '@angular/core';
import { catchError, firstValueFrom, of, tap } from 'rxjs';
import { AccessGateway } from './access-gateway';
import { SessionStore } from './session-store';

@Injectable({ providedIn: 'root' })
export class AccessSync {
  private readonly gateway = inject(AccessGateway);
  private readonly session = inject(SessionStore);
  private loadedFor: string | null = null;

  constructor() {
    effect(() => {
      if (this.session.accessToken() !== this.loadedFor) {
        void this.load();
      }
    });
  }

  load(): Promise<unknown> {
    const token = this.session.accessToken();
    this.loadedFor = token;
    if (!token) {
      this.session.restrict([]);
      return Promise.resolve();
    }
    return firstValueFrom(
      this.gateway.denied().pipe(
        catchError(() => of([])),
        tap((codes) => this.session.restrict(codes)),
      ),
    );
  }
}
