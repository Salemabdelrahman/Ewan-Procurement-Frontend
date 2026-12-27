import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_BASE_URL } from '@core/config/api-base-url.token';
import { HANDLE_ERROR_LOCALLY } from '@core/http/http-context';
import { map, Observable } from 'rxjs';
import { SupplierFile, SupplierFileOwner, SupplierGateway } from '../application/supplier-gateway';
import {
  BankChange,
  BankChangeInput,
  BankChangeStatus,
  Compliance,
  DocumentInput,
  HrVendor,
  ProductOption,
  Qualification,
  QualificationInput,
  QualificationQuery,
  SettableSupplierStatus,
  Supplier,
  SupplierQuery,
  SupplierStatus,
  SupplierTerms,
} from '../domain/supplier.model';
import {
  AttachmentDto,
  BankChangeRequestDto,
  BankChangeRequestedDto,
  CreatedSupplierDto,
  HrVendorOptionDto,
  ProductPageDto,
  QualificationDto,
  SupplierComplianceDto,
  SupplierStatusChangedDto,
  SupplierSummaryDto,
} from './supplier.dto';

@Injectable()
export class SupplierApiGateway extends SupplierGateway {
  private readonly http = inject(HttpClient);
  private readonly api = inject(API_BASE_URL).replace(/\/+$/, '');
  private readonly local = { context: new HttpContext().set(HANDLE_ERROR_LOCALLY, true) };

  override canManage(): Observable<boolean> {
    return this.http
      .get<{ readonly canManage: boolean }>(`${this.api}/suppliers/access`, this.local)
      .pipe(map((access) => access.canManage));
  }

  override suppliers(query: SupplierQuery): Observable<readonly Supplier[]> {
    let params = new HttpParams();
    if (query.search) {
      params = params.set('query', query.search);
    }
    if (query.status !== null) {
      params = params.set('status', query.status);
    }
    return this.http
      .get<SupplierSummaryDto[]>(`${this.api}/suppliers`, { params })
      .pipe(map((items) => items.map(toSupplier)));
  }

  override supplier(supplierId: string): Observable<Supplier> {
    return this.http
      .get<SupplierSummaryDto>(`${this.api}/suppliers/${supplierId}`)
      .pipe(map(toSupplier));
  }

  override setStatus(
    supplierId: string,
    status: SettableSupplierStatus,
  ): Observable<SupplierStatus> {
    return this.http
      .put<SupplierStatusChangedDto>(
        `${this.api}/suppliers/${supplierId}/status`,
        { status },
        this.local,
      )
      .pipe(map((changed) => changed.status));
  }

  override updateTerms(supplierId: string, terms: SupplierTerms): Observable<void> {
    return this.http
      .put(`${this.api}/suppliers/${supplierId}/terms`, terms, this.local)
      .pipe(map(() => undefined));
  }

  override hrVendors(search: string): Observable<readonly HrVendor[]> {
    const params = search ? new HttpParams().set('query', search) : undefined;
    return this.http
      .get<HrVendorOptionDto[]>(`${this.api}/suppliers/hr-vendors`, { ...this.local, params })
      .pipe(
        map((items) =>
          items.map(({ vendor, linkedSupplierId }) => ({
            id: vendor.id,
            nameAr: vendor.arabicName,
            nameEn: vendor.englishName,
            taxNumber: vendor.taxNumber,
            commercialRegistrationNumber: vendor.commercialRegistrationNumber,
            currencyCode: vendor.currencyCode,
            categoryNameAr: vendor.categoryNameAr,
            categoryNameEn: vendor.categoryNameEn,
            isInactive: vendor.isInactive,
            linkedSupplierId,
          })),
        ),
      );
  }

  override linkHrVendor(hrVendorId: number): Observable<string> {
    return this.http
      .post<CreatedSupplierDto>(`${this.api}/suppliers/hr-links`, { hrVendorId }, this.local)
      .pipe(map((created) => created.id));
  }

  override refreshFromHr(supplierId: string): Observable<Supplier> {
    return this.http
      .post<SupplierSummaryDto>(`${this.api}/suppliers/${supplierId}/hr-refresh`, null, this.local)
      .pipe(map(toSupplier));
  }

  override bankChanges(
    status: BankChangeStatus | null,
    supplierId: string | null,
  ): Observable<readonly BankChange[]> {
    let params = new HttpParams();
    if (status !== null) {
      params = params.set('status', status);
    }
    if (supplierId) {
      params = params.set('supplierId', supplierId);
    }
    return this.http
      .get<BankChangeRequestDto[]>(`${this.api}/suppliers/bank-change-requests`, { params })
      .pipe(map((items) => items.map(toBankChange)));
  }

  override requestBankChange(supplierId: string, input: BankChangeInput): Observable<string> {
    return this.http
      .post<BankChangeRequestedDto>(
        `${this.api}/suppliers/${supplierId}/bank-change-requests`,
        input,
        this.local,
      )
      .pipe(map((requested) => requested.requestId));
  }

  override approveBankChange(requestId: string): Observable<void> {
    return this.http
      .post(`${this.api}/suppliers/bank-change-requests/${requestId}/approve`, null, this.local)
      .pipe(map(() => undefined));
  }

  override rejectBankChange(requestId: string, reason: string): Observable<void> {
    return this.http
      .post(
        `${this.api}/suppliers/bank-change-requests/${requestId}/reject`,
        { reason },
        this.local,
      )
      .pipe(map(() => undefined));
  }

  override compliance(supplierId: string): Observable<Compliance> {
    return this.http
      .get<SupplierComplianceDto>(`${this.api}/suppliers/${supplierId}/compliance`)
      .pipe(
        map((dto) => ({
          documents: dto.currentDocuments.map((document) => ({
            id: document.id,
            type: document.documentType,
            number: document.documentNumber,
            expiresAt: document.expiresAtUtc,
            evidenceId: document.evidenceReference,
            isExpired: document.isExpired,
            isExpiringSoon: document.isExpiringSoon,
          })),
          missingDocumentTypes: dto.missingRequiredDocumentTypes,
          isCompliant: dto.isDocumentCompliant,
        })),
      );
  }

  override registerDocument(supplierId: string, input: DocumentInput): Observable<void> {
    return this.http
      .post(
        `${this.api}/suppliers/${supplierId}/documents`,
        {
          documentType: input.type,
          documentNumber: input.number,
          expiresAtUtc: `${input.expiresOn}T23:59:59Z`,
          evidenceReference: input.evidenceId,
        },
        this.local,
      )
      .pipe(map(() => undefined));
  }

  override qualifications(query: QualificationQuery): Observable<readonly Qualification[]> {
    let params = new HttpParams();
    if (query.status !== null) {
      params = params.set('status', query.status);
    }
    if (query.supplierId) {
      params = params.set('supplierId', query.supplierId);
    }
    return this.http
      .get<QualificationDto[]>(`${this.api}/suppliers/qualifications`, { params })
      .pipe(
        map((items) =>
          items.map((dto) => ({
            id: dto.id,
            supplierId: dto.supplierId,
            supplierCode: dto.supplierCode,
            supplierName: dto.supplierName,
            productId: dto.productId,
            productCode: dto.productCode,
            productNameAr: dto.productNameAr,
            productNameEn: dto.productNameEn,
            supplierSku: dto.supplierSku,
            leadTimeDays: dto.leadTimeDays,
            isPreferred: dto.isPreferred,
            status: dto.status,
            requestedBy: dto.requestedBy,
            requestedAt: dto.requestedAtUtc,
            reviewedBy: dto.reviewedBy,
          })),
        ),
      );
  }

  override requestQualification(supplierId: string, input: QualificationInput): Observable<void> {
    return this.http
      .post(`${this.api}/suppliers/${supplierId}/qualifications`, input, this.local)
      .pipe(map(() => undefined));
  }

  override approveQualification(qualificationId: string): Observable<void> {
    return this.http
      .post(`${this.api}/suppliers/qualifications/${qualificationId}/approve`, null, this.local)
      .pipe(map(() => undefined));
  }

  override rejectQualification(qualificationId: string): Observable<void> {
    return this.http
      .post(`${this.api}/suppliers/qualifications/${qualificationId}/reject`, null, this.local)
      .pipe(map(() => undefined));
  }

  override products(search: string): Observable<readonly ProductOption[]> {
    let params = new HttpParams().set('status', 2).set('page', 1).set('pageSize', 20);
    if (search) {
      params = params.set('query', search);
    }
    return this.http.get<ProductPageDto>(`${this.api}/products`, { ...this.local, params }).pipe(
      map((page) =>
        page.items.map((item) => ({
          id: item.id,
          code: item.code,
          nameAr: item.arabicName,
          nameEn: item.englishName,
        })),
      ),
    );
  }

  override files(owner: SupplierFileOwner, ownerId: string): Observable<readonly SupplierFile[]> {
    const params = new HttpParams().set('ownerType', owner).set('ownerId', ownerId);
    return this.http.get<AttachmentDto[]>(`${this.api}/attachments`, { params }).pipe(
      map((items) =>
        items.map((item) => ({
          id: item.id,
          name: item.fileName,
          size: item.length,
          ready: item.scanStatus === 'Clean',
        })),
      ),
    );
  }

  override uploadFile(owner: SupplierFileOwner, ownerId: string, file: File): Observable<string> {
    const body = new FormData();
    body.append('OwnerType', owner);
    body.append('OwnerId', ownerId);
    body.append('File', file);
    return this.http
      .post<AttachmentDto>(`${this.api}/attachments`, body, this.local)
      .pipe(map((saved) => saved.id));
  }

  override fileContent(fileId: string): Observable<Blob> {
    return this.http.get(`${this.api}/attachments/${fileId}`, {
      ...this.local,
      responseType: 'blob',
    });
  }
}

function toSupplier(dto: SupplierSummaryDto): Supplier {
  return {
    id: dto.id,
    code: dto.code,
    nameAr: dto.legalName,
    nameEn: dto.englishName,
    taxNumber: dto.taxNumber,
    commercialRegistrationNumber: dto.commercialRegistrationNumber,
    currencyCode: dto.currencyCode,
    phone: dto.phone,
    email: dto.email,
    categoryNameAr: dto.categoryNameAr,
    categoryNameEn: dto.categoryNameEn,
    status: dto.status,
    currentMaskedIban: dto.currentMaskedIban,
    bankName: dto.bankName,
    hasPendingBankChange: dto.hasPendingBankChange,
    hrVendorId: dto.hrVendorId,
    hrSyncedAt: dto.hrSyncedAtUtc,
    isInactiveInHr: dto.isInactiveInHr,
    terms: {
      paymentTermDays: dto.paymentTermDays,
      creditLimit: dto.creditLimit,
      defaultLeadTimeDays: dto.defaultLeadTimeDays,
    },
  };
}

function toBankChange(dto: BankChangeRequestDto): BankChange {
  const rejected = dto.status === 3;
  return {
    id: dto.id,
    supplierId: dto.supplierId,
    supplierCode: dto.supplierCode,
    supplierName: dto.supplierName,
    previousMaskedIban: dto.previousMaskedIban,
    maskedIban: dto.maskedIban,
    bankName: dto.bankName,
    requestedBy: dto.requestedBy,
    requestedAt: dto.requestedAtUtc,
    status: dto.status,
    reviewedBy: rejected ? dto.rejectedBy : dto.approvedBy,
    reviewedAt: rejected ? dto.rejectedAtUtc : dto.approvedAtUtc,
    rejectionReason: dto.rejectionReason,
    proofCount: dto.proofCount,
  };
}
