import { HttpContext, HttpContextToken } from '@angular/common/http';
import { uuid } from '@shared/utils/uuid';

/** Do not send the token and do not react to 401 (login, refresh). */
export const SKIP_AUTH = new HttpContextToken<boolean>(() => false);

/** The caller shows the error itself, so no toast. */
export const HANDLE_ERROR_LOCALLY = new HttpContextToken<boolean>(() => false);

/** Do not show the global progress bar (polling, background refresh). */
export const SKIP_LOADING = new HttpContextToken<boolean>(() => false);

export const IDEMPOTENCY_KEY = new HttpContextToken<string | null>(() => null);

/**
 * Marks a posting command (receipt, issue, payment…). Create the key once per user action and
 * reuse it for every retry of that action, so the server cannot post twice.
 */
export function withIdempotencyKey(key = uuid(), context = new HttpContext()): HttpContext {
  return context.set(IDEMPOTENCY_KEY, key);
}
