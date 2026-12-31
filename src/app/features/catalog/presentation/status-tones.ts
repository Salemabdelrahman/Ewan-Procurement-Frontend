import { Tone } from '@shared/models/tone';
import { CatalogStatus, RequestStatus } from '../domain/catalog.model';

export const STATUS_TONES: Readonly<Record<CatalogStatus, Tone>> = {
  1: 'warning',
  2: 'success',
  3: 'neutral',
  4: 'danger',
};

export const REQUEST_STATUS_TONES: Readonly<Record<RequestStatus, Tone>> = {
  1: 'warning',
  2: 'success',
  3: 'danger',
};
