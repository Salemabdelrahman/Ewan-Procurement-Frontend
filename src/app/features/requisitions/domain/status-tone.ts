import { Tone } from '@shared/models/tone';
import { RequisitionStatusId } from './requisition.model';

const TONES: Readonly<Record<RequisitionStatusId, Tone>> = {
  1: 'neutral',
  2: 'warning',
  3: 'brand',
  4: 'brand',
  5: 'info',
  6: 'info',
  7: 'success',
  8: 'warning',
  9: 'danger',
  10: 'neutral',
};

export function statusTone(status: RequisitionStatusId): Tone {
  return TONES[status];
}
