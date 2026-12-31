import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_BASE_URL } from '@core/config/api-base-url.token';
import { HANDLE_ERROR_LOCALLY } from '@core/http/http-context';
import { map, Observable } from 'rxjs';
import { FinanceGateway } from '../application/finance-gateway';
import {
  CreditStep,
  FinanceOperations,
  InvoiceDetails,
  NewInvoice,
  PaymentStep,
  PostingStep,
} from '../domain/finance.model';

@Injectable()
export class FinanceApiGateway extends FinanceGateway {
  private readonly http = inject(HttpClient);
  private readonly root = inject(API_BASE_URL).replace(/\/+$/, '');
  private readonly local = { context: new HttpContext().set(HANDLE_ERROR_LOCALLY, true) };

  override operations(): Observable<FinanceOperations> {
    return this.http.get<FinanceOperations>(`${this.root}/supplier-invoices/operations`);
  }

  override invoice(id: string): Observable<InvoiceDetails> {
    return this.http.get<InvoiceDetails>(this.url('supplier-invoices', id));
  }

  override registerInvoice(input: NewInvoice): Observable<string> {
    return this.http
      .post<{ readonly id: string }>(`${this.root}/supplier-invoices`, input, this.local)
      .pipe(map(({ id }) => id));
  }

  override match(id: string): Observable<void> {
    return this.send(`${this.url('supplier-invoices', id)}/match`, null);
  }

  override overrideMatch(id: string, reason: string): Observable<void> {
    return this.send(`${this.url('supplier-invoices', id)}/match-override`, { reason });
  }

  override cancelInvoice(id: string): Observable<void> {
    return this.send(`${this.url('supplier-invoices', id)}/cancel`, null);
  }

  override postInvoice(id: string, operationKey: string): Observable<void> {
    return this.send(`${this.root}/accounting/supplier-invoice-postings`, {
      invoiceId: id,
      operationKey,
    });
  }

  override requestPayment(
    invoiceId: string,
    amount: number,
    operationKey: string,
  ): Observable<void> {
    return this.send(`${this.root}/payment-requests`, {
      supplierInvoiceId: invoiceId,
      amount,
      operationKey,
    });
  }

  override movePayment(id: string, step: PaymentStep): Observable<void> {
    return this.send(`${this.url('payment-requests', id)}/${step}`, null);
  }

  override confirmPayment(id: string, reference: string): Observable<void> {
    return this.send(`${this.url('payment-requests', id)}/confirm`, {
      externalReference: reference,
    });
  }

  override failPayment(id: string, reason: string): Observable<void> {
    return this.send(`${this.url('payment-requests', id)}/fail`, { reason });
  }

  override movePosting(id: string, step: PostingStep): Observable<void> {
    return this.send(`${this.url('accounting/postings', id)}/${step}`, null);
  }

  override acceptPosting(id: string, reference: string): Observable<void> {
    return this.send(`${this.url('accounting/postings', id)}/accept`, {
      externalReference: reference,
    });
  }

  override failPosting(id: string, reason: string): Observable<void> {
    return this.send(`${this.url('accounting/postings', id)}/fail`, { reason });
  }

  override requestCredit(
    invoiceId: string,
    number: string,
    amount: number,
    reason: string,
    operationKey: string,
  ): Observable<void> {
    return this.send(`${this.root}/supplier-credit-notes`, {
      supplierInvoiceId: invoiceId,
      creditNoteNumber: number,
      amount,
      reason,
      operationKey,
    });
  }

  override reviewCredit(id: string, step: CreditStep): Observable<void> {
    return this.send(`${this.url('supplier-credit-notes', id)}/${step}`, null);
  }

  override postCredit(id: string, operationKey: string): Observable<void> {
    return this.send(`${this.root}/accounting/supplier-credit-note-postings`, {
      creditNoteId: id,
      operationKey,
    });
  }

  private url(resource: string, id: string): string {
    return `${this.root}/${resource}/${encodeURIComponent(id)}`;
  }

  private send(url: string, body: unknown): Observable<void> {
    return this.http.post(url, body, this.local).pipe(map(() => undefined));
  }
}
