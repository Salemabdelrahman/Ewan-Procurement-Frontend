import { BankChangeStatus, QualificationStatus, SupplierStatus } from '../domain/supplier.model';

export interface SupplierSummaryDto {
  readonly id: string;
  readonly code: string;
  readonly legalName: string;
  readonly taxNumber: string;
  readonly currencyCode: string;
  readonly status: SupplierStatus;
  readonly currentMaskedIban: string | null;
  readonly bankName: string | null;
  readonly englishName: string;
  readonly commercialRegistrationNumber: string | null;
  readonly phone: string | null;
  readonly email: string | null;
  readonly categoryNameAr: string | null;
  readonly categoryNameEn: string | null;
  readonly hrVendorId: number | null;
  readonly hrSyncedAtUtc: string | null;
  readonly isInactiveInHr: boolean;
  readonly paymentTermDays: number | null;
  readonly creditLimit: number | null;
  readonly defaultLeadTimeDays: number | null;
  readonly hasPendingBankChange: boolean;
}

export interface HrVendorOptionDto {
  readonly vendor: {
    readonly id: number;
    readonly arabicName: string;
    readonly englishName: string;
    readonly taxNumber: string | null;
    readonly commercialRegistrationNumber: string | null;
    readonly currencyCode: string;
    readonly categoryNameAr: string | null;
    readonly categoryNameEn: string | null;
    readonly isInactive: boolean;
  };
  readonly linkedSupplierId: string | null;
}

export interface CreatedSupplierDto {
  readonly id: string;
  readonly code: string;
}

export interface SupplierStatusChangedDto {
  readonly supplierId: string;
  readonly status: SupplierStatus;
}

export interface BankChangeRequestDto {
  readonly id: string;
  readonly supplierId: string;
  readonly supplierCode: string;
  readonly supplierName: string;
  readonly previousMaskedIban: string | null;
  readonly maskedIban: string;
  readonly bankName: string;
  readonly requestedBy: string;
  readonly requestedAtUtc: string;
  readonly status: BankChangeStatus;
  readonly approvedBy: string | null;
  readonly approvedAtUtc: string | null;
  readonly rejectedBy: string | null;
  readonly rejectedAtUtc: string | null;
  readonly rejectionReason: string | null;
  readonly proofCount: number;
}

export interface BankChangeRequestedDto {
  readonly requestId: string;
  readonly supplierId: string;
  readonly maskedIban: string;
}

export interface SupplierDocumentDto {
  readonly id: string;
  readonly documentType: string;
  readonly documentNumber: string;
  readonly expiresAtUtc: string;
  readonly evidenceReference: string;
  readonly isExpired: boolean;
  readonly isExpiringSoon: boolean;
}

export interface SupplierComplianceDto {
  readonly supplierId: string;
  readonly currentDocuments: readonly SupplierDocumentDto[];
  readonly missingRequiredDocumentTypes: readonly string[];
  readonly hasExpiredRequiredDocuments: boolean;
  readonly isDocumentCompliant: boolean;
}

export interface QualificationDto {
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
  readonly requestedAtUtc: string;
  readonly reviewedBy: string | null;
}

export interface ProductPageDto {
  readonly items: readonly {
    readonly id: string;
    readonly code: string;
    readonly arabicName: string;
    readonly englishName: string;
  }[];
}

export interface AttachmentDto {
  readonly id: string;
  readonly fileName: string;
  readonly length: number;
  readonly scanStatus: string;
}
