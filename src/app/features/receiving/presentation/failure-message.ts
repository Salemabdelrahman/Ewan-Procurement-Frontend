import { AppError } from '@core/errors/app-error';

export interface FailureMessage {
  readonly text: string | undefined;
  readonly key: string;
}

export function toFailureMessage(error: AppError): FailureMessage {
  return { text: error.detail, key: error.messageKey };
}
