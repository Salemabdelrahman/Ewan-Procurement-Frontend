import { AppError } from '@core/errors/app-error';

/** What a form shows when saving fails: the server's own text when it sent one, else a key. */
export interface FailureMessage {
  readonly text: string | undefined;
  readonly key: string;
}

export function toFailureMessage(error: AppError): FailureMessage {
  return { text: error.detail, key: error.messageKey };
}
