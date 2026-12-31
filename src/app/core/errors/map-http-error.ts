import { HttpErrorResponse } from '@angular/common/http';
import { AppError, AppErrorKind } from './app-error';

const KIND_BY_STATUS: Readonly<Record<number, AppErrorKind>> = {
  0: 'network',
  400: 'validation',
  401: 'unauthenticated',
  403: 'forbidden',
  404: 'not-found',
  409: 'conflict',
  412: 'conflict',
  422: 'business',
  502: 'unavailable',
  503: 'unavailable',
  504: 'unavailable',
};

/**
 * Turns any failed response into an AppError. Understands RFC 7807 ProblemDetails
 * (the new API) and the `{ IsSuccess, FailedReason, Message }` envelope of the existing ERP APIs.
 */
export function mapHttpError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }
  if (!(error instanceof HttpErrorResponse)) {
    return new AppError({ kind: 'unknown', cause: error });
  }

  const body = asRecord(error.error);
  return new AppError({
    kind: KIND_BY_STATUS[error.status] ?? (error.status >= 500 ? 'server' : 'unknown'),
    status: error.status,
    code:
      text(body['errorCode']) ??
      text(body['code']) ??
      text(body['failedReason']) ??
      text(body['FailedReason']),
    // 5xx bodies can contain technical details, so they are never shown.
    detail:
      error.status >= 500
        ? undefined
        : (text(body['detail']) ?? text(body['message']) ?? text(body['Message'])),
    fieldErrors: fieldErrors(body['errors']),
    traceId: text(body['traceId']) ?? error.headers.get('X-Correlation-Id') ?? undefined,
    cause: error,
  });
}

function fieldErrors(value: unknown): Record<string, readonly string[]> {
  return Object.fromEntries(
    Object.entries(asRecord(value)).map(([field, messages]) => [
      // ASP.NET sends "Lines[0].Quantity"; the client model uses camelCase.
      field.replace(/(^|\.)([A-Z])/g, (match) => match.toLowerCase()),
      Array.isArray(messages) ? messages.map(String) : [String(messages)],
    ]),
  );
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined;
}
