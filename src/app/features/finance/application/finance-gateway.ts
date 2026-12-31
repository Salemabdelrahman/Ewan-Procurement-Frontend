import { Observable } from 'rxjs';
import {
  CreditStep,
  FinanceOperations,
  InvoiceDetails,
  NewInvoice,
  PaymentStep,
  PostingStep,
} from '../domain/finance.model';

export abstract class FinanceGateway {
  abstract operations(): Observable<FinanceOperations>;
  abstract invoice(id: string): Observable<InvoiceDetails>;
  abstract registerInvoice(input: NewInvoice): Observable<string>;
  abstract match(id: string): Observable<void>;
  abstract overrideMatch(id: string, reason: string): Observable<void>;
  abstract cancelInvoice(id: string): Observable<void>;
  abstract postInvoice(id: string, operationKey: string): Observable<void>;
  abstract requestPayment(
    invoiceId: string,
    amount: number,
    operationKey: string,
  ): Observable<void>;
  abstract movePayment(id: string, step: PaymentStep): Observable<void>;
  abstract confirmPayment(id: string, reference: string): Observable<void>;
  abstract failPayment(id: string, reason: string): Observable<void>;
  abstract movePosting(id: string, step: PostingStep): Observable<void>;
  abstract acceptPosting(id: string, reference: string): Observable<void>;
  abstract failPosting(id: string, reason: string): Observable<void>;
  abstract requestCredit(
    invoiceId: string,
    number: string,
    amount: number,
    reason: string,
    operationKey: string,
  ): Observable<void>;
  abstract reviewCredit(id: string, step: CreditStep): Observable<void>;
  abstract postCredit(id: string, operationKey: string): Observable<void>;
}
