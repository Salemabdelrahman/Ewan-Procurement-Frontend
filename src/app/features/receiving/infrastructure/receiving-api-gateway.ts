import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_BASE_URL } from '@core/config/api-base-url.token';
import { HANDLE_ERROR_LOCALLY } from '@core/http/http-context';
import { map, Observable } from 'rxjs';
import { ReceivingGateway } from '../application/receiving-gateway';
import {
  InspectionLine,
  NewReceipt,
  ReceiptDetails,
  ReceivingOperations,
} from '../domain/receiving.model';

@Injectable()
export class ReceivingApiGateway extends ReceivingGateway {
  private readonly http = inject(HttpClient);
  private readonly root = inject(API_BASE_URL).replace(/\/+$/, '');
  private readonly local = { context: new HttpContext().set(HANDLE_ERROR_LOCALLY, true) };

  override operations(): Observable<ReceivingOperations> {
    return this.http.get<ReceivingOperations>(`${this.root}/goods-receipts/operations`);
  }

  override receipt(id: string): Observable<ReceiptDetails> {
    return this.http.get<ReceiptDetails>(this.receiptUrl(id));
  }

  override createReceipt(input: NewReceipt): Observable<string> {
    return this.http
      .post<{ readonly id: string }>(`${this.root}/goods-receipts`, input, this.local)
      .pipe(map(({ id }) => id));
  }

  override submitForInspection(id: string): Observable<void> {
    return this.send(`${this.receiptUrl(id)}/submit-inspection`, null);
  }

  override inspect(id: string, lines: readonly InspectionLine[]): Observable<void> {
    return this.send(`${this.receiptUrl(id)}/inspect`, { lines });
  }

  override post(id: string, operationKey: string): Observable<void> {
    return this.send(`${this.receiptUrl(id)}/post`, { operationKey });
  }

  override cancel(id: string): Observable<void> {
    return this.send(`${this.receiptUrl(id)}/cancel`, null);
  }

  override acceptService(purchaseOrderLineId: string, amount: number): Observable<void> {
    return this.send(`${this.root}/service-acceptances`, {
      purchaseOrderLineId,
      acceptedAmount: amount,
    });
  }

  override createReturn(
    goodsReceiptLineId: string,
    quantity: number,
    reason: string,
  ): Observable<void> {
    return this.send(`${this.root}/supplier-returns`, { goodsReceiptLineId, quantity, reason });
  }

  override approveReturn(id: string): Observable<void> {
    return this.send(`${this.returnUrl(id)}/approve`, null);
  }

  override dispatchReturn(id: string): Observable<void> {
    return this.send(`${this.returnUrl(id)}/dispatch`, null);
  }

  private receiptUrl(id: string): string {
    return `${this.root}/goods-receipts/${encodeURIComponent(id)}`;
  }

  private returnUrl(id: string): string {
    return `${this.root}/supplier-returns/${encodeURIComponent(id)}`;
  }

  private send(url: string, body: unknown): Observable<void> {
    return this.http.post(url, body, this.local).pipe(map(() => undefined));
  }
}
