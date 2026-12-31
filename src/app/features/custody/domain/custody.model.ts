export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export const ADVANCE_STATUS: Readonly<
  Record<number, { readonly key: string; readonly tone: Tone }>
> = {
  1: { key: 'pendingApproval', tone: 'warning' },
  2: { key: 'approved', tone: 'info' },
  3: { key: 'issued', tone: 'info' },
  4: { key: 'partiallySettled', tone: 'warning' },
  5: { key: 'settled', tone: 'success' },
  6: { key: 'rejected', tone: 'danger' },
};

export type AdvanceStep = 'approve' | 'reject' | 'issue';

export interface Settlement {
  readonly id: string;
  readonly documentedAmount: number;
  readonly returnedCashAmount: number;
  readonly evidenceReference: string;
  readonly approvedByName: string;
  readonly settledAtUtc: string;
}

export interface Advance {
  readonly id: string;
  readonly employeeId: string;
  readonly employeeName: string;
  readonly amount: number;
  readonly settledAmount: number;
  readonly outstandingAmount: number;
  readonly currencyCode: string;
  readonly purpose: string;
  readonly status: number;
  readonly createdByName: string;
  readonly createdAtUtc: string;
  readonly approvedByName: string | null;
  readonly issuedByName: string | null;
  readonly issuedAtUtc: string | null;
  readonly settlements: readonly Settlement[];
  readonly canApprove: boolean;
  readonly canReject: boolean;
  readonly canIssue: boolean;
  readonly canSettle: boolean;
}

export interface Asset {
  readonly id: string;
  readonly productName: string;
  readonly serialNumber: string;
  readonly custodianId: string;
  readonly custodianName: string;
  readonly receiptNumber: string;
  readonly acquisitionCost: number;
  readonly acquiredAtUtc: string;
}

export interface AssetCandidate {
  readonly goodsReceiptLineId: string;
  readonly receiptNumber: string;
  readonly productName: string;
  readonly warehouseName: string;
  readonly unitCost: number;
  readonly serialNumbers: readonly string[];
}

export interface CustodyOperations {
  readonly advances: readonly Advance[];
  readonly assets: readonly Asset[];
  readonly candidates: readonly AssetCandidate[];
}

export interface Employee {
  readonly id: string;
  readonly name: string;
  readonly userName: string;
}

export interface NewAdvance {
  readonly employeeId: string;
  readonly amount: number;
  readonly currencyCode: string;
  readonly purpose: string;
}

export interface NewSettlement {
  readonly documentedAmount: number;
  readonly returnedCashAmount: number;
  readonly evidenceReference: string;
}

export interface NewAsset {
  readonly goodsReceiptLineId: string;
  readonly serialNumber: string;
  readonly custodianId: string;
  readonly acquisitionCost: number;
}

export function asUtc(value: string): string {
  return /(Z|[+-]\d\d:\d\d)$/.test(value) ? value : `${value}Z`;
}

export function money(value: number, currency: string): string {
  return `${value.toLocaleString('en', { maximumFractionDigits: 2 })} ${currency}`.trim();
}
