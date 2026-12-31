import { Observable } from 'rxjs';
import {
  InspectionLine,
  NewReceipt,
  ReceiptDetails,
  ReceivingOperations,
} from '../domain/receiving.model';

export abstract class ReceivingGateway {
  abstract operations(): Observable<ReceivingOperations>;
  abstract receipt(id: string): Observable<ReceiptDetails>;
  abstract createReceipt(input: NewReceipt): Observable<string>;
  abstract submitForInspection(id: string): Observable<void>;
  abstract inspect(id: string, lines: readonly InspectionLine[]): Observable<void>;
  abstract post(id: string, operationKey: string): Observable<void>;
  abstract cancel(id: string): Observable<void>;
  abstract acceptService(purchaseOrderLineId: string, amount: number): Observable<void>;
  abstract createReturn(
    goodsReceiptLineId: string,
    quantity: number,
    reason: string,
  ): Observable<void>;
  abstract approveReturn(id: string): Observable<void>;
  abstract dispatchReturn(id: string): Observable<void>;
}
