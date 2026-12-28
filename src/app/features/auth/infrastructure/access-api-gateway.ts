import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { AccessGateway } from '@core/auth/access-gateway';
import { API_BASE_URL } from '@core/config/api-base-url.token';
import { HANDLE_ERROR_LOCALLY } from '@core/http/http-context';
import { map, Observable } from 'rxjs';

@Injectable()
export class AccessApiGateway extends AccessGateway {
  private readonly http = inject(HttpClient);
  private readonly root = inject(API_BASE_URL).replace(/\/+$/, '');

  override denied(): Observable<readonly string[]> {
    return this.http
      .get<{ readonly denied: readonly string[] }>(`${this.root}/purchasing/me/permissions`, {
        context: new HttpContext().set(HANDLE_ERROR_LOCALLY, true),
      })
      .pipe(map((access) => access.denied));
  }
}
