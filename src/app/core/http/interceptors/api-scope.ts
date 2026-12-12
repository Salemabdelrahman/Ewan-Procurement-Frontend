import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { API_BASE_URL } from '../../config/api-base-url.token';
import { SECURITY_API_URL } from '../../config/security-api-url.token';
import { isApiRequest } from '../is-api-request';

/** Runs an interceptor for our own API and Security endpoints only. */
export function forApi(interceptor: HttpInterceptorFn): HttpInterceptorFn {
  return (request, next) => {
    const isBackendRequest =
      isApiRequest(request.url, inject(API_BASE_URL)) ||
      isApiRequest(request.url, inject(SECURITY_API_URL));

    return isBackendRequest ? interceptor(request, next) : next(request);
  };
}
