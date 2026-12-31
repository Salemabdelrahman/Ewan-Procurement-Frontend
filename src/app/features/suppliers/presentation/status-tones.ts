import { Tone } from '@shared/models/tone';
import { BankChangeStatus, QualificationStatus, SupplierStatus } from '../domain/supplier.model';

export const SUPPLIER_STATUS_TONES: Readonly<Record<SupplierStatus, Tone>> = {
  1: 'warning',
  2: 'success',
  3: 'danger',
  4: 'neutral',
};

export const BANK_CHANGE_TONES: Readonly<Record<BankChangeStatus, Tone>> = {
  1: 'warning',
  2: 'success',
  3: 'danger',
};

export const QUALIFICATION_TONES: Readonly<Record<QualificationStatus, Tone>> = {
  1: 'warning',
  2: 'success',
  3: 'danger',
  4: 'neutral',
};
