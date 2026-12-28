import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_BASE_URL } from '@core/config/api-base-url.token';
import { HANDLE_ERROR_LOCALLY } from '@core/http/http-context';
import { map, Observable } from 'rxjs';
import { ProcurementGateway } from '../application/procurement-gateway';
import {
  NewOrder,
  NewQuotation,
  NewRfq,
  OrderDetails,
  OrderLineInput,
  OrderSummary,
  ProcurementPolicy,
  PurchaseDemand,
  RfqDetails,
  RfqSummary,
  SupplierChoice,
} from '../domain/procurement.model';

const ACTIVE_SUPPLIER = 2;

@Injectable()
export class ProcurementApiGateway extends ProcurementGateway {
  private readonly http = inject(HttpClient);
  private readonly root = inject(API_BASE_URL).replace(/\/+$/, '');
  private readonly local = { context: new HttpContext().set(HANDLE_ERROR_LOCALLY, true) };

  override demands(): Observable<readonly PurchaseDemand[]> {
    return this.http.get<readonly PurchaseDemand[]>(`${this.root}/purchase-demands`);
  }

  override policy(): Observable<ProcurementPolicy> {
    return this.http.get<ProcurementPolicy>(`${this.root}/procurement-policies/current`);
  }

  override suppliers(): Observable<readonly SupplierChoice[]> {
    const params = new HttpParams().set('status', ACTIVE_SUPPLIER);
    return this.http.get<readonly SupplierChoice[]>(`${this.root}/suppliers`, { params });
  }

  override rfqs(): Observable<readonly RfqSummary[]> {
    return this.http.get<readonly RfqSummary[]>(`${this.root}/rfqs`);
  }

  override rfq(id: string): Observable<RfqDetails> {
    return this.http.get<RfqDetails>(this.rfqUrl(id));
  }

  override createRfq(input: NewRfq): Observable<string> {
    return this.create(`${this.root}/rfqs`, input);
  }

  override sendRfq(id: string): Observable<void> {
    return this.post(`${this.rfqUrl(id)}/send`, null);
  }

  override cancelRfq(id: string): Observable<void> {
    return this.post(`${this.rfqUrl(id)}/cancel`, null);
  }

  override quote(rfqId: string, input: NewQuotation): Observable<void> {
    return this.post(`${this.rfqUrl(rfqId)}/quotations`, input);
  }

  override award(rfqId: string, quotationId: string, reason: string): Observable<void> {
    return this.post(`${this.rfqUrl(rfqId)}/evaluate`, {
      quotationId,
      selectionReason: reason,
      committeeWorkflowInstanceId: null,
    });
  }

  override propose(rfqId: string, quotationId: string, reason: string): Observable<void> {
    return this.post(`${this.rfqUrl(rfqId)}/committee`, {
      quotationId,
      selectionReason: reason,
      committeeWorkflowInstanceId: null,
    });
  }

  override orderFromAward(rfqId: string, requiredByUtc: string): Observable<string> {
    return this.create(`${this.rfqUrl(rfqId)}/purchase-order`, { requiredByUtc });
  }

  override orders(): Observable<readonly OrderSummary[]> {
    return this.http.get<readonly OrderSummary[]>(`${this.root}/purchase-orders`);
  }

  override order(id: string): Observable<OrderDetails> {
    return this.http.get<OrderDetails>(this.orderUrl(id));
  }

  override createOrder(input: NewOrder): Observable<string> {
    return this.create(`${this.root}/purchase-orders`, {
      ...input,
      sourceRfqId: null,
      sourceQuotationId: null,
    });
  }

  override submitOrder(id: string, revisionNumber: number): Observable<void> {
    return this.post(`${this.orderUrl(id)}/submit`, { revisionNumber });
  }

  override sendOrder(id: string, revisionNumber: number): Observable<void> {
    return this.post(`${this.orderUrl(id)}/send`, { revisionNumber });
  }

  override cancelOrder(id: string, revisionNumber: number, reason: string): Observable<void> {
    return this.post(`${this.orderUrl(id)}/cancel`, { revisionNumber, reason });
  }

  override reviseOrder(
    id: string,
    revisionNumber: number,
    reason: string,
    lines: readonly OrderLineInput[],
  ): Observable<void> {
    return this.post(`${this.orderUrl(id)}/revise`, { revisionNumber, reason, lines });
  }

  private rfqUrl(id: string): string {
    return `${this.root}/rfqs/${encodeURIComponent(id)}`;
  }

  private orderUrl(id: string): string {
    return `${this.root}/purchase-orders/${encodeURIComponent(id)}`;
  }

  private create(url: string, body: unknown): Observable<string> {
    return this.http.post<{ readonly id: string }>(url, body, this.local).pipe(map(({ id }) => id));
  }

  private post(url: string, body: unknown): Observable<void> {
    return this.http.post(url, body, this.local).pipe(map(() => undefined));
  }
}
