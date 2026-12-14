import { map, OperatorFunction } from 'rxjs';
import { AppError } from '../errors/app-error';

/** Envelope returned by Ewan/Digitals APIs (supports both PascalCase and camelCase JSON). */
export interface LegacyResult<T> {
  readonly IsSuccess?: boolean;
  readonly isSuccess?: boolean;
  readonly FailedReason?: string;
  readonly failedReason?: string;
  readonly Message?: string;
  readonly message?: string;
  readonly Data?: T;
  readonly data?: T;
}

/** For gateways that call an Ewan/Digitals API envelope: returns the data or throws an AppError. */
export function unwrapLegacyResult<T>(): OperatorFunction<LegacyResult<T>, T> {
  return map((result) => {
    const succeeded = result.isSuccess ?? result.IsSuccess ?? false;
    if (!succeeded) {
      throw new AppError({
        kind: 'business',
        status: 200,
        code: result.failedReason ?? result.FailedReason,
        detail: result.message ?? result.Message,
      });
    }
    return (result.data ?? result.Data) as T;
  });
}
