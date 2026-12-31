import { Tone } from '@shared/models/tone';

export interface PurchaseDemand {
  readonly demandId: string;
  readonly demandLineId: string;
  readonly requisitionId: string;
  readonly requisitionLineId: string;
  readonly requisitionNumber: string;
  readonly productId: string;
  readonly productCode: string;
  readonly productName: string;
  readonly uomId: string;
  readonly uomName: string;
  readonly specification: string;
  readonly requiredByUtc: string | null;
  readonly estimatedUnitPrice: number | null;
  readonly quantity: number;
  readonly inOpenRfq: boolean;
}

export interface ProcurementPolicy {
  readonly currencyCode: string;
  readonly directPurchaseBelow: number;
  readonly committeeAbove: number;
  readonly middleMinimumQuotes: number;
  readonly highMinimumQuotes: number;
}

export interface SupplierChoice {
  readonly id: string;
  readonly code: string;
  readonly legalName: string;
}

export interface DemandAllocation {
  readonly demandLineId: string;
  readonly requisitionLineId: string;
  readonly quantity: number;
}

export interface DemandGroup {
  readonly key: string;
  readonly productId: string;
  readonly productName: string;
  readonly uomId: string;
  readonly uomName: string;
  readonly specification: string;
  readonly quantity: number;
  readonly estimatedUnitPrice: number | null;
  readonly allocations: readonly DemandAllocation[];
}

export interface NewRfq {
  readonly currencyCode: string;
  readonly closesAtUtc: string;
  readonly supplierIds: readonly string[];
  readonly lines: readonly {
    readonly productId: string;
    readonly specification: string;
    readonly quantity: number;
    readonly uomId: string;
    readonly demandAllocations: readonly DemandAllocation[];
  }[];
}

export interface OrderLineInput {
  readonly productId: string;
  readonly quantity: number;
  readonly uomId: string;
  readonly unitPrice: number;
  readonly taxRate: number;
  readonly requiredByUtc: string;
  readonly allocations: readonly DemandAllocation[];
}

export interface NewOrder {
  readonly supplierId: string;
  readonly currencyCode: string;
  readonly directPurchaseJustification: string;
  readonly lines: readonly OrderLineInput[];
}

export interface NewQuotation {
  readonly supplierId: string;
  readonly validUntilUtc: string;
  readonly lines: readonly {
    readonly rfqLineId: string;
    readonly unitPrice: number;
    readonly taxRate: number;
    readonly leadTimeDays: number;
    readonly isSpecificationCompliant: boolean;
  }[];
}

export type RfqStatusId = 1 | 2 | 3 | 4 | 5;

export interface RfqSummary {
  readonly id: string;
  readonly number: string;
  readonly currencyCode: string;
  readonly closesAtUtc: string;
  readonly status: RfqStatusId;
  readonly lineCount: number;
  readonly supplierCount: number;
  readonly quotationCount: number;
  readonly createdByName: string;
  readonly committeePending: boolean;
}

export interface RfqLine {
  readonly id: string;
  readonly productCode: string;
  readonly productName: string;
  readonly uomName: string;
  readonly specification: string;
  readonly quantity: number;
  readonly requisitionNumbers: readonly string[];
}

export interface RfqSupplier {
  readonly supplierId: string;
  readonly name: string;
  readonly hasQuoted: boolean;
}

export interface Quotation {
  readonly id: string;
  readonly supplierId: string;
  readonly supplierName: string;
  readonly validUntilUtc: string;
  readonly total: number;
  readonly compliant: boolean;
  readonly expired: boolean;
  readonly leadTimeDays: number;
  readonly minimumQuotations: number;
  readonly committeeRequired: boolean;
  readonly lines: readonly {
    readonly rfqLineId: string;
    readonly unitPrice: number;
    readonly taxRate: number;
  }[];
}

export interface RfqDetails {
  readonly id: string;
  readonly number: string;
  readonly currencyCode: string;
  readonly createdByName: string;
  readonly closesAtUtc: string;
  readonly status: RfqStatusId;
  readonly selectedQuotationId: string | null;
  readonly selectionReason: string | null;
  readonly committeePending: boolean;
  readonly canSend: boolean;
  readonly canQuote: boolean;
  readonly canAward: boolean;
  readonly canCancel: boolean;
  readonly isCreator: boolean;
  readonly purchaseOrderId: string | null;
  readonly suppliers: readonly RfqSupplier[];
  readonly lines: readonly RfqLine[];
  readonly quotations: readonly Quotation[];
}

export type OrderStatusId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface OrderSummary {
  readonly id: string;
  readonly number: string;
  readonly supplierName: string;
  readonly currencyCode: string;
  readonly total: number;
  readonly status: OrderStatusId;
  readonly revisionNumber: number;
  readonly createdAtUtc: string;
  readonly isDirect: boolean;
}

export interface OrderLine {
  readonly id: string;
  readonly productId: string;
  readonly productCode: string;
  readonly productName: string;
  readonly uomId: string;
  readonly uomName: string;
  readonly orderedQuantity: number;
  readonly unitPrice: number;
  readonly taxRate: number;
  readonly total: number;
  readonly requiredByUtc: string;
  readonly acceptedQuantity: number;
  readonly allocations: readonly (DemandAllocation & { readonly requisitionNumber: string })[];
}

export interface OrderDetails {
  readonly id: string;
  readonly number: string;
  readonly supplierName: string;
  readonly currencyCode: string;
  readonly status: OrderStatusId;
  readonly revisionNumber: number;
  readonly total: number;
  readonly sourceRfqId: string | null;
  readonly sourceRfqNumber: string | null;
  readonly directPurchaseJustification: string | null;
  readonly createdByName: string;
  readonly approvedByName: string | null;
  readonly createdAtUtc: string;
  readonly cancellationReason: string | null;
  readonly canSubmit: boolean;
  readonly canSend: boolean;
  readonly canRevise: boolean;
  readonly canCancel: boolean;
  readonly lines: readonly OrderLine[];
  readonly revisions: readonly {
    readonly revisionNumber: number;
    readonly previousTotal: number;
    readonly reason: string;
    readonly revisedBy: string;
    readonly revisedAtUtc: string;
  }[];
}

export interface StatusView {
  readonly key: string;
  readonly tone: Tone;
}

export const RFQ_STATUS: Readonly<Record<RfqStatusId, StatusView>> = {
  1: { key: 'draft', tone: 'neutral' },
  2: { key: 'sent', tone: 'info' },
  3: { key: 'closed', tone: 'warning' },
  4: { key: 'awarded', tone: 'success' },
  5: { key: 'cancelled', tone: 'danger' },
};

export const ORDER_STATUS: Readonly<Record<OrderStatusId, StatusView>> = {
  1: { key: 'draft', tone: 'neutral' },
  2: { key: 'pending', tone: 'warning' },
  3: { key: 'approved', tone: 'success' },
  4: { key: 'sent', tone: 'info' },
  5: { key: 'partiallyReceived', tone: 'info' },
  6: { key: 'fullyReceived', tone: 'success' },
  7: { key: 'closed', tone: 'neutral' },
  8: { key: 'cancelled', tone: 'danger' },
  9: { key: 'returned', tone: 'warning' },
  10: { key: 'rejected', tone: 'danger' },
};

export function asUtc(iso: string): string {
  return /(Z|[+-]\d{2}:\d{2})$/.test(iso) ? iso : `${iso}Z`;
}

export function localToUtc(date: string, hour: number): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day, hour).toISOString();
}

export function endOfDayUtc(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day, 23, 59, 59).toISOString();
}

export function today(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function groupDemands(demands: readonly PurchaseDemand[]): readonly DemandGroup[] {
  const groups = new Map<string, PurchaseDemand[]>();
  for (const demand of demands) {
    const key = `${demand.productId}|${demand.uomId}`;
    groups.set(key, [...(groups.get(key) ?? []), demand]);
  }
  return [...groups].map(([key, items]) => {
    const [first] = items;
    const specification = [...new Set(items.map((item) => item.specification.trim()))]
      .filter(Boolean)
      .join(' — ');
    return {
      key,
      productId: first.productId,
      productName: first.productName,
      uomId: first.uomId,
      uomName: first.uomName,
      specification: specification || first.productName,
      quantity: items.reduce((sum, item) => sum + item.quantity, 0),
      estimatedUnitPrice: first.estimatedUnitPrice,
      allocations: items.map((item) => ({
        demandLineId: item.demandLineId,
        requisitionLineId: item.requisitionLineId,
        quantity: item.quantity,
      })),
    };
  });
}
