import { map, OperatorFunction } from 'rxjs';
import { AppError } from '../errors/app-error';

/** Envelope of the existing ERP APIs, which answer HTTP 200 even when the command failed. */
export interface LegacyResult<T> {
  readonly IsSuccess: boolean;
  readonly FailedReason?: string;
  readonly Message?: string;
  readonly Data: T;
}

/** For gateways that call an existing ERP API: returns the data or throws an AppError. */
export function unwrapLegacyResult<T>(): OperatorFunction<LegacyResult<T>, T> {
  return map((result) => {
    if (!result.IsSuccess) {
      throw new AppError({
        kind: 'business',
        status: 200,
        code: result.FailedReason,
        detail: result.Message,
      });
    }
    return result.Data;
  });
}
