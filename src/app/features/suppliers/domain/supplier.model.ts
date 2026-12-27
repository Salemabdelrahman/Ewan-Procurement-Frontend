export type SupplierStatus = 1 | 2 | 3 | 4;
export type SettableSupplierStatus = 2 | 3 | 4;
export type SupplierStatusKey = 'pending' | 'active' | 'held' | 'inactive';
export const SUPPLIER_STATUSES: readonly SupplierStatus[] = [1, 2, 3, 4];
export const SUPPLIER_STATUS_KEYS: Readonly<Record<SupplierStatus, SupplierStatusKey>> = {
  1: 'pending',
  2: 'active',
  3: 'held',
  4: 'inactive',
};

export type BankChangeStatus = 1 | 2 | 3;
export type BankChangeStatusKey = 'pending' | 'approved' | 'rejected';
export const BANK_CHANGE_STATUSES: readonly BankChangeStatus[] = [1, 2, 3];
export const BANK_CHANGE_STATUS_KEYS: Readonly<Record<BankChangeStatus, BankChangeStatusKey>> = {
  1: 'pending',
  2: 'approved',
  3: 'rejected',
};

export type QualificationStatus = 1 | 2 | 3 | 4;
export type QualificationStatusKey = 'pending' | 'active' | 'rejected' | 'superseded';
export const QUALIFICATION_STATUSES: readonly QualificationStatus[] = [1, 2, 3, 4];
export const QUALIFICATION_STATUS_KEYS: Readonly<
  Record<QualificationStatus, QualificationStatusKey>
> = {
  1: 'pending',
  2: 'active',
  3: 'rejected',
  4: 'superseded',
};

export interface Supplier {
  readonly id: string;
  readonly code: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly taxNumber: string;
  readonly commercialRegistrationNumber: string | null;
  readonly currencyCode: string;
  readonly phone: string | null;
  readonly email: string | null;
  readonly categoryNameAr: string | null;
  readonly categoryNameEn: string | null;
  readonly status: SupplierStatus;
  readonly currentMaskedIban: string | null;
  readonly bankName: string | null;
  readonly hasPendingBankChange: boolean;
  readonly hrVendorId: number | null;
  readonly hrSyncedAt: string | null;
  readonly isInactiveInHr: boolean;
  readonly terms: SupplierTerms;
}

export interface SupplierTerms {
  readonly paymentTermDays: number | null;
  readonly creditLimit: number | null;
  readonly defaultLeadTimeDays: number | null;
}

export interface SupplierQuery {
  readonly search: string;
  readonly status: SupplierStatus | null;
}

export interface HrVendor {
  readonly id: number;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly taxNumber: string | null;
  readonly commercialRegistrationNumber: string | null;
  readonly currencyCode: string;
  readonly categoryNameAr: string | null;
  readonly categoryNameEn: string | null;
  readonly isInactive: boolean;
  readonly linkedSupplierId: string | null;
}

export interface BankChange {
  readonly id: string;
  readonly supplierId: string;
  readonly supplierCode: string;
  readonly supplierName: string;
  readonly previousMaskedIban: string | null;
  readonly maskedIban: string;
  readonly bankName: string;
  readonly requestedBy: string;
  readonly requestedAt: string;
  readonly status: BankChangeStatus;
  readonly reviewedBy: string | null;
  readonly reviewedAt: string | null;
  readonly rejectionReason: string | null;
  readonly proofCount: number;
}

export interface BankChangeInput {
  readonly iban: string;
  readonly bankName: string;
}

export interface SupplierDocument {
  readonly id: string;
  readonly type: string;
  readonly number: string;
  readonly expiresAt: string;
  readonly evidenceId: string;
  readonly isExpired: boolean;
  readonly isExpiringSoon: boolean;
}

export interface Compliance {
  readonly documents: readonly SupplierDocument[];
  readonly missingDocumentTypes: readonly string[];
  readonly isCompliant: boolean;
}

export interface DocumentInput {
  readonly type: string;
  readonly number: string;
  readonly expiresOn: string;
  readonly evidenceId: string;
}

export interface Qualification {
  readonly id: string;
  readonly supplierId: string;
  readonly supplierCode: string;
  readonly supplierName: string;
  readonly productId: string;
  readonly productCode: string;
  readonly productNameAr: string;
  readonly productNameEn: string;
  readonly supplierSku: string;
  readonly leadTimeDays: number;
  readonly isPreferred: boolean;
  readonly status: QualificationStatus;
  readonly requestedBy: string;
  readonly requestedAt: string;
  readonly reviewedBy: string | null;
}

export interface QualificationQuery {
  readonly status: QualificationStatus | null;
  readonly supplierId: string | null;
}

export interface QualificationInput {
  readonly productId: string;
  readonly supplierSku: string;
  readonly leadTimeDays: number;
  readonly isPreferred: boolean;
}

export interface ProductOption {
  readonly id: string;
  readonly code: string;
  readonly nameAr: string;
  readonly nameEn: string;
}

export const DOCUMENT_TYPES = [
  'CR',
  'VAT',
  'ZAKAT',
  'GOSI',
  'MUNICIPALITY',
  'BANK_LETTER',
] as const;

export function localName(
  item: { readonly nameAr: string; readonly nameEn: string },
  language: string,
): string {
  return language === 'en' && item.nameEn ? item.nameEn : item.nameAr;
}

export function localCategory(
  item: { readonly categoryNameAr: string | null; readonly categoryNameEn: string | null },
  language: string,
): string {
  return (language === 'en' ? item.categoryNameEn : item.categoryNameAr) ?? '—';
}
