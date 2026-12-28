type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
type Status = Readonly<Record<number, { readonly key: string; readonly tone: Tone }>>;

export const INVOICE_STATUS: Status = {
  1: { key: 'registered', tone: 'neutral' },
  2: { key: 'matched', tone: 'info' },
  3: { key: 'exception', tone: 'danger' },
  4: { key: 'posted', tone: 'info' },
  5: { key: 'partiallyPaid', tone: 'warning' },
  6: { key: 'paid', tone: 'success' },
  7: { key: 'cancelled', tone: 'neutral' },
  8: { key: 'partiallyCredited', tone: 'warning' },
  9: { key: 'credited', tone: 'success' },
};

export const PAYMENT_STATUS: Status = {
  2: { key: 'pendingApproval', tone: 'warning' },
  3: { key: 'approved', tone: 'info' },
  4: { key: 'executing', tone: 'info' },
  5: { key: 'paid', tone: 'success' },
  6: { key: 'failed', tone: 'danger' },
  7: { key: 'cancelled', tone: 'neutral' },
};

export const POSTING_STATUS: Status = {
  1: { key: 'pending', tone: 'warning' },
  2: { key: 'accepted', tone: 'success' },
  3: { key: 'failed', tone: 'danger' },
  4: { key: 'reversed', tone: 'neutral' },
};

export const CREDIT_STATUS: Status = {
  1: { key: 'pendingApproval', tone: 'warning' },
  2: { key: 'approved', tone: 'info' },
  3: { key: 'posting', tone: 'info' },
  4: { key: 'posted', tone: 'success' },
  5: { key: 'rejected', tone: 'danger' },
};

export interface InvoiceSummary {
  readonly id: string;
  readonly supplierName: string;
  readonly supplierInvoiceNumber: string;
  readonly invoiceDateUtc: string;
  readonly dueDateUtc: string;
  readonly currencyCode: string;
  readonly status: number;
  readonly total: number;
  readonly outstandingAmount: number;
}

export interface CreditNoteItem {
  readonly id: string;
  readonly supplierInvoiceId: string;
  readonly supplierInvoiceNumber: string;
  readonly supplierName: string;
  readonly creditNoteNumber: string;
  readonly amount: number;
  readonly currencyCode: string;
  readonly reason: string;
  readonly status: number;
  readonly requestedBy: string;
  readonly canApprove: boolean;
  readonly canPost: boolean;
}

export interface PaymentItem {
  readonly id: string;
  readonly supplierInvoiceNumber: string;
  readonly supplierName: string;
  readonly amount: number;
  readonly currencyCode: string;
  readonly status: number;
  readonly createdBy: string;
  readonly createdAtUtc: string;
  readonly failureReason: string | null;
  readonly externalReference: string | null;
  readonly canApprove: boolean;
  readonly canExecute: boolean;
  readonly canConfirm: boolean;
  readonly canRetry: boolean;
  readonly canCancel: boolean;
}

export interface PostingItem {
  readonly id: string;
  readonly sourceType: 'SupplierInvoice' | 'SupplierCreditNote';
  readonly sourceReference: string;
  readonly currencyCode: string;
  readonly status: number;
  readonly totalDebit: number;
  readonly failureReason: string | null;
  readonly externalReference: string | null;
  readonly canDispatch: boolean;
  readonly canAccept: boolean;
  readonly canFail: boolean;
  readonly canRetry: boolean;
}

export interface InvoiceableLine {
  readonly purchaseOrderLineId: string;
  readonly productName: string;
  readonly uomName: string;
  readonly quantity: number;
  readonly unitPrice: number;
  readonly taxRate: number;
  readonly isService: boolean;
}

export interface InvoiceableOrder {
  readonly id: string;
  readonly number: string;
  readonly supplierId: string;
  readonly supplierName: string;
  readonly currencyCode: string;
  readonly lines: readonly InvoiceableLine[];
}

export interface FinanceOperations {
  readonly invoices: readonly InvoiceSummary[];
  readonly creditNotes: readonly CreditNoteItem[];
  readonly payments: readonly PaymentItem[];
  readonly postings: readonly PostingItem[];
  readonly invoiceableOrders: readonly InvoiceableOrder[];
}

export interface InvoiceLine {
  readonly id: string;
  readonly description: string;
  readonly purchaseOrderNumber: string;
  readonly quantity: number;
  readonly unitPrice: number;
  readonly taxRate: number;
  readonly total: number;
  readonly orderedUnitPrice: number;
  readonly orderedTaxRate: number;
  readonly acceptedQuantity: number;
}

export interface InvoiceDetails {
  readonly id: string;
  readonly supplierName: string;
  readonly number: string;
  readonly invoiceDateUtc: string;
  readonly dueDateUtc: string;
  readonly currencyCode: string;
  readonly status: number;
  readonly total: number;
  readonly paidAmount: number;
  readonly creditedAmount: number;
  readonly outstandingAmount: number;
  readonly availableToPay: number;
  readonly registeredByName: string;
  readonly matchOverriddenByName: string | null;
  readonly matchOverrideReason: string | null;
  readonly canMatch: boolean;
  readonly canOverride: boolean;
  readonly canCancel: boolean;
  readonly canPost: boolean;
  readonly canRequestPayment: boolean;
  readonly lines: readonly InvoiceLine[];
  readonly exceptions: readonly { readonly lineId: string; readonly code: string }[];
}

export interface NewInvoice {
  readonly supplierId: string;
  readonly supplierInvoiceNumber: string;
  readonly invoiceDateUtc: string;
  readonly dueDateUtc: string;
  readonly currencyCode: string;
  readonly lines: readonly {
    readonly purchaseOrderLineId: string;
    readonly description: string;
    readonly quantity: number;
    readonly unitPrice: number;
    readonly taxRate: number;
  }[];
}

export type PaymentStep = 'approve' | 'execute' | 'retry' | 'cancel';
export type PostingStep = 'dispatch' | 'retry';
export type CreditStep = 'approve' | 'reject';

export function asUtc(iso: string): string {
  return /(Z|[+-]\d{2}:\d{2})$/.test(iso) ? iso : `${iso}Z`;
}

export function today(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function lineTotal(quantity: number, unitPrice: number, taxRate: number): number {
  return Math.round((quantity * unitPrice * (1 + taxRate / 100) + Number.EPSILON) * 100) / 100;
}

export function money(amount: number, currency: string): string {
  return `${amount.toLocaleString('en', { maximumFractionDigits: 2 })} ${currency}`;
}
