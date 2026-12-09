import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { API_BASE_URL } from '../../config/api-base-url.token';
import { isApiRequest } from '../is-api-request';

/** Runs an interceptor for our own API only. */
export function forApi(interceptor: HttpInterceptorFn): HttpInterceptorFn {
  return (request, next) =>
    isApiRequest(request.url, inject(API_BASE_URL)) ? interceptor(request, next) : next(request);
}
