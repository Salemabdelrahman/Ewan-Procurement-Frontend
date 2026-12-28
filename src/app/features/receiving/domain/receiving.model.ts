export type ReceiptStatus = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type ReturnStatus = 1 | 2 | 3 | 4;

type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export const RECEIPT_STATUS: Readonly<Record<ReceiptStatus, { key: string; tone: Tone }>> = {
  1: { key: 'draft', tone: 'neutral' },
  2: { key: 'pendingInspection', tone: 'warning' },
  3: { key: 'approved', tone: 'info' },
  4: { key: 'partiallyApproved', tone: 'info' },
  5: { key: 'rejected', tone: 'danger' },
  6: { key: 'posted', tone: 'success' },
  7: { key: 'cancelled', tone: 'neutral' },
};

export const RETURN_STATUS: Readonly<Record<ReturnStatus, { key: string; tone: Tone }>> = {
  1: { key: 'draft', tone: 'warning' },
  2: { key: 'approved', tone: 'info' },
  3: { key: 'dispatched', tone: 'success' },
  4: { key: 'closed', tone: 'neutral' },
};

export interface ReceivableLine {
  readonly purchaseOrderLineId: string;
  readonly productId: string;
  readonly productCode: string;
  readonly productName: string;
  readonly uomName: string;
  readonly orderedQuantity: number;
  readonly acceptedQuantity: number;
  readonly openQuantity: number;
  readonly tracksSerials: boolean;
  readonly tracksExpiry: boolean;
  readonly requiredByUtc: string;
}

export interface ReceivableOrder {
  readonly id: string;
  readonly number: string;
  readonly supplierName: string;
  readonly lines: readonly ReceivableLine[];
}

export interface ReceivingWarehouse {
  readonly id: string;
  readonly name: string;
  readonly locations: readonly { readonly id: string; readonly name: string }[];
}

export interface ReceiptSummary {
  readonly id: string;
  readonly number: string;
  readonly purchaseOrderNumber: string;
  readonly supplierName: string;
  readonly warehouseName: string;
  readonly status: ReceiptStatus;
  readonly receivedQuantity: number;
  readonly acceptedQuantity: number;
  readonly rejectedQuantity: number;
  readonly heldQuantity: number;
  readonly receivedBy: string;
  readonly receivedAtUtc: string;
}

export interface ReturnableLine {
  readonly goodsReceiptLineId: string;
  readonly goodsReceiptNumber: string;
  readonly productCode: string;
  readonly productName: string;
  readonly supplierName: string;
  readonly rejectedQuantity: number;
  readonly heldQuantity: number;
  readonly returnableQuantity: number;
  readonly defectReason: string | null;
}

export interface SupplierReturnItem {
  readonly id: string;
  readonly goodsReceiptNumber: string;
  readonly productName: string;
  readonly supplierName: string;
  readonly quantity: number;
  readonly reason: string;
  readonly createdBy: string;
  readonly createdAtUtc: string;
  readonly status: ReturnStatus;
  readonly canApprove: boolean;
  readonly canDispatch: boolean;
}

export interface ServiceLine {
  readonly purchaseOrderLineId: string;
  readonly purchaseOrderNumber: string;
  readonly supplierName: string;
  readonly productName: string;
  readonly currencyCode: string;
  readonly orderedAmount: number;
  readonly acceptedAmount: number;
  readonly remainingAmount: number;
  readonly requiredByUtc: string;
}

export interface ReceivingOperations {
  readonly receipts: readonly ReceiptSummary[];
  readonly returnableLines: readonly ReturnableLine[];
  readonly supplierReturns: readonly SupplierReturnItem[];
  readonly serviceLines: readonly ServiceLine[];
  readonly receivableOrders: readonly ReceivableOrder[];
  readonly warehouses: readonly ReceivingWarehouse[];
}

export interface ReceiptLine {
  readonly id: string;
  readonly productCode: string;
  readonly productName: string;
  readonly uomName: string;
  readonly locationName: string | null;
  readonly receivedQuantity: number;
  readonly acceptedQuantity: number;
  readonly rejectedQuantity: number;
  readonly heldQuantity: number;
  readonly lotNumber: string | null;
  readonly expiresAtUtc: string | null;
  readonly inspectorName: string | null;
  readonly defectReason: string | null;
  readonly serialNumbers: readonly string[];
}

export interface ReceiptDetails {
  readonly id: string;
  readonly number: string;
  readonly purchaseOrderId: string;
  readonly purchaseOrderNumber: string;
  readonly supplierName: string;
  readonly warehouseName: string;
  readonly receivedByName: string;
  readonly receivedAtUtc: string;
  readonly postedByName: string | null;
  readonly postedAtUtc: string | null;
  readonly status: ReceiptStatus;
  readonly isReceiver: boolean;
  readonly canSubmit: boolean;
  readonly canInspect: boolean;
  readonly canPost: boolean;
  readonly canCancel: boolean;
  readonly lines: readonly ReceiptLine[];
}

export interface NewReceiptLine {
  readonly purchaseOrderLineId: string;
  readonly productId: string;
  readonly locationId: string | null;
  readonly receivedQuantity: number;
  readonly lotNumber: string | null;
  readonly expiresAtUtc: string | null;
  readonly serialNumbers: readonly string[];
}

export interface NewReceipt {
  readonly purchaseOrderId: string;
  readonly warehouseId: string;
  readonly lines: readonly NewReceiptLine[];
}

export interface InspectionLine {
  readonly lineId: string;
  readonly acceptedQuantity: number;
  readonly rejectedQuantity: number;
  readonly heldQuantity: number;
  readonly defectReason: string | null;
}

export function asUtc(iso: string): string {
  return /(Z|[+-]\d{2}:\d{2})$/.test(iso) ? iso : `${iso}Z`;
}

export function parseSerials(text: string): readonly string[] {
  return text
    .split(/[\n,،]/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function roundQuantity(value: number): number {
  return Math.round(value * 10000) / 10000;
}
