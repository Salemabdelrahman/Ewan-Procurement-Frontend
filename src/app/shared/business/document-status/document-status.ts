import { Tone } from '@shared/models/tone';

/**
 * Document states from README section 5. Codes are stable and language neutral;
 * the labels live in the `status` translations. Phase 0 may still rename some of them.
 */
export type RequisitionStatus =
  | 'Draft'
  | 'PendingApproval'
  | 'Approved'
  | 'UnderInventoryReview'
  | 'InFulfillment'
  | 'PartiallyFulfilled'
  | 'Fulfilled'
  | 'ReturnedForCorrection'
  | 'Rejected'
  | 'Cancelled';

export type RfqStatus =
  'Draft' | 'Published' | 'QuotationsReceived' | 'Evaluated' | 'Closed' | 'Cancelled';

export type PurchaseOrderStatus =
  | 'Draft'
  | 'PendingApproval'
  | 'Approved'
  | 'Sent'
  | 'PartiallyReceived'
  | 'FullyReceived'
  | 'Closed'
  | 'Rejected'
  | 'Cancelled';

export type GoodsReceiptStatus =
  | 'Draft'
  | 'UnderInspection'
  | 'Accepted'
  | 'PartiallyAccepted'
  | 'Posted'
  | 'Rejected'
  | 'Cancelled';

export type StockIssueStatus =
  | 'Draft'
  | 'PendingApproval'
  | 'Approved'
  | 'PartiallyIssued'
  | 'Issued'
  | 'Acknowledged'
  | 'Cancelled';

export type SupplierInvoiceStatus =
  | 'Draft'
  | 'UnderMatching'
  | 'MatchingException'
  | 'Approved'
  | 'PartiallyPaid'
  | 'Paid'
  | 'Rejected'
  | 'Cancelled';

export type PaymentRequestStatus =
  | 'Draft'
  | 'PendingApproval'
  | 'Approved'
  | 'Processing'
  | 'Paid'
  | 'Failed'
  | 'Rejected'
  | 'Cancelled';

export type DocumentStatus =
  | RequisitionStatus
  | RfqStatus
  | PurchaseOrderStatus
  | GoodsReceiptStatus
  | StockIssueStatus
  | SupplierInvoiceStatus
  | PaymentRequestStatus;

/** Same meaning, same colour in every module. The compiler rejects a status without a colour. */
export const STATUS_TONE: Readonly<Record<DocumentStatus, Tone>> = {
  Draft: 'neutral',
  Cancelled: 'neutral',
  Closed: 'neutral',
  PendingApproval: 'warning',
  UnderInventoryReview: 'warning',
  UnderInspection: 'warning',
  UnderMatching: 'warning',
  ReturnedForCorrection: 'warning',
  PartiallyFulfilled: 'info',
  PartiallyReceived: 'info',
  PartiallyAccepted: 'info',
  PartiallyIssued: 'info',
  PartiallyPaid: 'info',
  InFulfillment: 'info',
  Processing: 'info',
  Published: 'info',
  QuotationsReceived: 'info',
  Sent: 'info',
  Approved: 'brand',
  Evaluated: 'brand',
  Issued: 'brand',
  Accepted: 'success',
  Acknowledged: 'success',
  Fulfilled: 'success',
  FullyReceived: 'success',
  Paid: 'success',
  Posted: 'success',
  Failed: 'danger',
  MatchingException: 'danger',
  Rejected: 'danger',
};
