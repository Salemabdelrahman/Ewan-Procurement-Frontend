import { HttpErrorResponse } from '@angular/common/http';
import en from '../../../../public/i18n/en.json';
import { AppError, KNOWN_CODES } from './app-error';
import { mapHttpError } from './map-http-error';

const response = (status: number, error: unknown) => new HttpErrorResponse({ status, error });

describe('mapHttpError', () => {
  it('reads ProblemDetails', () => {
    const error = mapHttpError(
      response(400, {
        errorCode: 'VALIDATION_FAILED',
        detail: 'Check the data',
        traceId: 't-1',
        errors: { 'Lines[0].Quantity': ['Must be positive'] },
      }),
    );
    expect(error).toMatchObject({
      kind: 'validation',
      code: 'VALIDATION_FAILED',
      detail: 'Check the data',
      traceId: 't-1',
      fieldErrors: { 'lines[0].quantity': ['Must be positive'] },
    });
  });

  it('reads the envelope of the existing ERP APIs', () => {
    const error = mapHttpError(response(422, { FailedReason: 'same-password', Message: 'نص' }));
    expect(error).toMatchObject({ code: 'same-password', detail: 'نص' });
    expect(error.messageKey).toBe('errors.kinds.business');
  });

  it('never shows the body of a server error', () => {
    const error = mapHttpError(response(500, { detail: 'SqlException at …' }));
    expect(error.detail).toBeUndefined();
    expect(error.messageKey).toBe('errors.kinds.server');
  });

  it('recognises a lost connection and unknown errors', () => {
    expect(mapHttpError(response(0, null)).kind).toBe('network');
    expect(mapHttpError(new Error('x')).kind).toBe('unknown');
  });

  it('keeps an AppError as it is', () => {
    const error = new AppError({ kind: 'business' });
    expect(mapHttpError(error)).toBe(error);
  });

  it('has a translation for every known code', () => {
    expect(Object.keys(en.errors.codes).sort()).toEqual([...KNOWN_CODES].sort());
  });
});
