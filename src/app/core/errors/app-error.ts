export type AppErrorKind =
  | 'network'
  | 'unauthenticated'
  | 'forbidden'
  | 'not-found'
  | 'validation'
  | 'conflict'
  | 'business'
  | 'unavailable'
  | 'server'
  | 'unknown';

export interface AppErrorInit {
  readonly kind: AppErrorKind;
  readonly status?: number;
  /** Stable backend code such as `INSUFFICIENT_STOCK`. */
  readonly code?: string;
  /** Text sent by the API, already in the user's language. */
  readonly detail?: string;
  readonly fieldErrors?: Readonly<Record<string, readonly string[]>>;
  readonly traceId?: string;
  readonly cause?: unknown;
}

/** The only error type that reaches pages and stores, whatever the backend sent. */
export class AppError extends Error {
  readonly kind: AppErrorKind;
  readonly status: number;
  readonly code?: string;
  readonly detail?: string;
  readonly fieldErrors: Readonly<Record<string, readonly string[]>>;
  readonly traceId?: string;

  constructor(init: AppErrorInit) {
    super(init.detail ?? init.code ?? init.kind, { cause: init.cause });
    this.name = 'AppError';
    this.kind = init.kind;
    this.status = init.status ?? 0;
    this.code = init.code;
    this.detail = init.detail;
    this.fieldErrors = init.fieldErrors ?? {};
    this.traceId = init.traceId;
  }

  /** Translation key used when the API did not send a message. */
  get messageKey(): string {
    return this.code && KNOWN_CODES.has(this.code)
      ? `errors.codes.${this.code}`
      : `errors.kinds.${this.kind}`;
  }
}

/** Codes from the API contract (README section 11.4) that have their own message. */
export const KNOWN_CODES: ReadonlySet<string> = new Set([
  'VALIDATION_FAILED',
  'FORBIDDEN_SCOPE',
  'DOCUMENT_NOT_FOUND',
  'INVALID_DOCUMENT_STATE',
  'INVALID_TRANSITION',
  'CONCURRENCY_CONFLICT',
  'STALE_DOCUMENT_VERSION',
  'IDEMPOTENCY_KEY_REUSE',
  'INSUFFICIENT_STOCK',
  'POLICY_VIOLATION',
  'APPROVAL_CONFLICT',
  'INVOICE_MISMATCH',
  'DEPENDENCY_UNAVAILABLE',
  'INVALID_CREDENTIALS',
  'INVALID_OTP',
  'AUTH_NOT_CONFIGURED',
]);

export function isConcurrencyConflict(error: unknown): boolean {
  return (
    error instanceof AppError &&
    (error.code === 'CONCURRENCY_CONFLICT' || error.code === 'STALE_DOCUMENT_VERSION')
  );
}
