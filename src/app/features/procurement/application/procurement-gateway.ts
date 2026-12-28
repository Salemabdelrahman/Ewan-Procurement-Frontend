import { Observable } from 'rxjs';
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

export abstract class ProcurementGateway {
  abstract demands(): Observable<readonly PurchaseDemand[]>;
  abstract policy(): Observable<ProcurementPolicy>;
  abstract suppliers(): Observable<readonly SupplierChoice[]>;
  abstract rfqs(): Observable<readonly RfqSummary[]>;
  abstract rfq(id: string): Observable<RfqDetails>;
  abstract createRfq(input: NewRfq): Observable<string>;
  abstract sendRfq(id: string): Observable<void>;
  abstract cancelRfq(id: string): Observable<void>;
  abstract quote(rfqId: string, input: NewQuotation): Observable<void>;
  abstract award(rfqId: string, quotationId: string, reason: string): Observable<void>;
  abstract propose(rfqId: string, quotationId: string, reason: string): Observable<void>;
  abstract orderFromAward(rfqId: string, requiredByUtc: string): Observable<string>;
  abstract orders(): Observable<readonly OrderSummary[]>;
  abstract order(id: string): Observable<OrderDetails>;
  abstract createOrder(input: NewOrder): Observable<string>;
  abstract submitOrder(id: string, revisionNumber: number): Observable<void>;
  abstract sendOrder(id: string, revisionNumber: number): Observable<void>;
  abstract cancelOrder(id: string, revisionNumber: number, reason: string): Observable<void>;
  abstract reviseOrder(
    id: string,
    revisionNumber: number,
    reason: string,
    lines: readonly OrderLineInput[],
  ): Observable<void>;
}
