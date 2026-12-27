import { Observable } from 'rxjs';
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

export type SupplierFileOwner = 'Supplier' | 'SupplierBankChange';

export interface SupplierFile {
  readonly id: string;
  readonly name: string;
  readonly size: number;
  readonly ready: boolean;
}

export abstract class SupplierGateway {
  abstract canManage(): Observable<boolean>;
  abstract suppliers(query: SupplierQuery): Observable<readonly Supplier[]>;
  abstract supplier(supplierId: string): Observable<Supplier>;
  abstract setStatus(
    supplierId: string,
    status: SettableSupplierStatus,
  ): Observable<SupplierStatus>;
  abstract updateTerms(supplierId: string, terms: SupplierTerms): Observable<void>;

  abstract hrVendors(search: string): Observable<readonly HrVendor[]>;
  abstract linkHrVendor(hrVendorId: number): Observable<string>;
  abstract refreshFromHr(supplierId: string): Observable<Supplier>;

  abstract bankChanges(
    status: BankChangeStatus | null,
    supplierId: string | null,
  ): Observable<readonly BankChange[]>;
  abstract requestBankChange(supplierId: string, input: BankChangeInput): Observable<string>;
  abstract approveBankChange(requestId: string): Observable<void>;
  abstract rejectBankChange(requestId: string, reason: string): Observable<void>;

  abstract compliance(supplierId: string): Observable<Compliance>;
  abstract registerDocument(supplierId: string, input: DocumentInput): Observable<void>;

  abstract qualifications(query: QualificationQuery): Observable<readonly Qualification[]>;
  abstract requestQualification(supplierId: string, input: QualificationInput): Observable<void>;
  abstract approveQualification(qualificationId: string): Observable<void>;
  abstract rejectQualification(qualificationId: string): Observable<void>;
  abstract products(search: string): Observable<readonly ProductOption[]>;

  abstract files(owner: SupplierFileOwner, ownerId: string): Observable<readonly SupplierFile[]>;
  abstract uploadFile(owner: SupplierFileOwner, ownerId: string, file: File): Observable<string>;
  abstract fileContent(fileId: string): Observable<Blob>;
}
