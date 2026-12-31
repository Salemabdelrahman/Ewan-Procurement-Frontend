export type ColumnKind = 'text' | 'number' | 'money' | 'date' | 'percent' | 'flag' | 'enum';

export interface ReportColumn {
  readonly field: string;
  readonly kind: ColumnKind;
  readonly enumKey?: string;
  readonly wrap?: boolean;
}

export type ReportToggle =
  'overdueOnly' | 'outstandingOnly' | 'belowReorderOnly' | 'nearExpiryOnly' | 'varianceOnly';

export interface ReportDefinition {
  readonly key: string;
  readonly path: string;
  readonly dateRange?: boolean;
  readonly toggles?: readonly ReportToggle[];
  readonly columns: readonly ReportColumn[];
}

export type ReportRow = Readonly<Record<string, unknown>>;

export interface ReportPage {
  readonly items: readonly ReportRow[];
  readonly totalCount: number;
}

export type ReportFilters = Readonly<Record<string, string | boolean | number>>;

const text = (field: string, wrap = false): ReportColumn => ({ field, kind: 'text', wrap });
const num = (field: string): ReportColumn => ({ field, kind: 'number' });
const money = (field: string): ReportColumn => ({ field, kind: 'money' });
const date = (field: string): ReportColumn => ({ field, kind: 'date' });
const choice = (field: string, enumKey: string): ReportColumn => ({
  field,
  kind: 'enum',
  enumKey,
});

export const REPORTS: readonly ReportDefinition[] = [
  {
    key: 'openOrders',
    path: 'open-purchase-orders',
    toggles: ['overdueOnly'],
    columns: [
      text('number'),
      text('supplierName', true),
      choice('status', 'orderStatus'),
      date('createdAtUtc'),
      date('nextRequiredByUtc'),
      money('orderedValue'),
      money('acceptedValue'),
      money('outstandingValue'),
    ],
  },
  {
    key: 'fulfillment',
    path: 'requisition-fulfillment',
    toggles: ['outstandingOnly'],
    columns: [
      text('requisitionNumber'),
      text('productName', true),
      text('beneficiaryName'),
      choice('status', 'requisitionStatus'),
      num('requestedQuantity'),
      num('reservedQuantity'),
      num('onOrderQuantity'),
      num('receivedQuantity'),
      num('issuedQuantity'),
      num('outstandingQuantity'),
    ],
  },
  {
    key: 'spend',
    path: 'procurement-spend',
    dateRange: true,
    columns: [
      text('supplierName', true),
      text('productName', true),
      num('purchaseOrderCount'),
      num('orderedQuantity'),
      num('acceptedQuantity'),
      money('netSpend'),
      money('taxAmount'),
      money('weightedAverageUnitPrice'),
      money('minimumUnitPrice'),
      money('maximumUnitPrice'),
    ],
  },
  {
    key: 'performance',
    path: 'supplier-performance',
    dateRange: true,
    columns: [
      text('supplierName', true),
      num('acceptedDeliveryLineCount'),
      num('onTimeDeliveryLineCount'),
      { field: 'onTimeDeliveryRate', kind: 'percent' },
      num('acceptedQuantity'),
      num('lateQuantity'),
      num('averageDelayDays'),
      num('averageOrderToReceiptDays'),
      date('lastReceiptAtUtc'),
    ],
  },
  {
    key: 'variance',
    path: 'purchase-price-variance',
    dateRange: true,
    toggles: ['varianceOnly'],
    columns: [
      text('supplierInvoiceNumber'),
      text('supplierName', true),
      text('purchaseOrderNumber'),
      text('productName', true),
      num('quantity'),
      money('orderedUnitPrice'),
      money('invoicedUnitPrice'),
      money('totalPriceVariance'),
      date('invoiceDateUtc'),
    ],
  },
  {
    key: 'inventory',
    path: 'inventory-health',
    toggles: ['belowReorderOnly', 'nearExpiryOnly'],
    columns: [
      text('productName', true),
      text('warehouseName', true),
      choice('condition', 'condition'),
      text('lotNumber'),
      date('expiresAtUtc'),
      num('onHandQuantity'),
      num('reservedQuantity'),
      num('availableQuantity'),
      num('reorderPoint'),
      { field: 'isBelowReorderPoint', kind: 'flag' },
    ],
  },
  {
    key: 'supplierAging',
    path: 'supplier-aging',
    columns: [
      text('supplierName', true),
      num('invoiceCount'),
      money('currentAmount'),
      money('days1To30'),
      money('days31To60'),
      money('days61To90'),
      money('over90Days'),
      money('totalOutstanding'),
    ],
  },
  {
    key: 'grni',
    path: 'grni',
    columns: [
      text('purchaseOrderNumber'),
      text('supplierName', true),
      text('productName', true),
      num('acceptedQuantity'),
      num('invoicedQuantity'),
      num('uninvoicedQuantity'),
      money('grniAmount'),
      date('oldestReceiptAtUtc'),
    ],
  },
  {
    key: 'inputVat',
    path: 'input-vat',
    dateRange: true,
    columns: [
      text('supplierInvoiceNumber'),
      text('supplierName', true),
      date('invoiceDateUtc'),
      choice('status', 'invoiceStatus'),
      money('originalNetAmount'),
      money('originalVatAmount'),
      money('creditedAmount'),
      money('remainingVatAmount'),
      money('remainingGrossAmount'),
    ],
  },
  {
    key: 'advances',
    path: 'advance-aging',
    toggles: ['overdueOnly'],
    columns: [
      text('employeeName'),
      money('issuedAmount'),
      money('settledAmount'),
      money('outstandingAmount'),
      date('issuedAtUtc'),
      num('ageDays'),
      { field: 'isOverdue', kind: 'flag' },
    ],
  },
  {
    key: 'departmentSpend',
    path: 'organization-spend',
    dateRange: true,
    columns: [
      text('departmentName', true),
      num('purchaseOrderCount'),
      num('allocatedQuantity'),
      money('netSpend'),
      money('taxAmount'),
      money('grossSpend'),
    ],
  },
  {
    key: 'financeExceptions',
    path: 'finance-exceptions',
    columns: [
      choice('type', 'exceptionType'),
      text('reference'),
      choice('status', 'exceptionStatus'),
      money('amount'),
      date('occurredAtUtc'),
    ],
  },
  {
    key: 'approvals',
    path: 'workflow-sla',
    toggles: ['overdueOnly'],
    columns: [
      choice('documentType', 'documentType'),
      text('stepName', true),
      text('assignedToName'),
      date('startedAtUtc'),
      date('dueAtUtc'),
      { field: 'isOverdue', kind: 'flag' },
    ],
  },
  {
    key: 'audit',
    path: 'audit-trail',
    dateRange: true,
    columns: [
      date('occurredAtUtc'),
      text('actorName'),
      choice('action', 'action'),
      choice('targetType', 'targetType'),
    ],
  },
];
