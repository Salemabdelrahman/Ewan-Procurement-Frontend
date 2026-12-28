import { WorkflowHistoryEntry } from '@shared/business/workflow/workflow.model';
import { WorkflowStepProgress } from '@shared/business/workflow/workflow-progress.model';
import { WorkflowDecision } from '@shared/business/workflow/workflow.model';

export type RequestDecision = WorkflowDecision;

export interface PendingRequest {
  readonly id: string;
  readonly documentId: string;
  readonly documentType: string;
  readonly documentVersion: number;
  readonly number: string;
  readonly requesterName: string;
  readonly amount: number | null;
  readonly stepName: string;
  readonly createdAt: string;
  readonly dueAt: string;
  readonly onBehalfOfName: string | null;
  readonly canReassign: boolean;
}

export interface PendingRequestGroup {
  readonly documentType: string;
  readonly items: readonly PendingRequest[];
}

export interface RequestLine {
  readonly productCode: string;
  readonly productName: string;
  readonly unitName: string;
  readonly quantity: number;
  readonly unitPrice: number | null;
}

export interface RequestDetails {
  readonly purpose: string | null;
  readonly warehouseName: string | null;
  readonly supplierName: string | null;
  readonly currencyCode: string | null;
  readonly amount: number | null;
  readonly lines: readonly RequestLine[];
  readonly steps: readonly WorkflowStepProgress[];
  readonly history: readonly WorkflowHistoryEntry[];
}

export interface Person {
  readonly id: string;
  readonly name: string;
  readonly userName: string;
}

export interface Delegation {
  readonly id: string;
  readonly delegatorName: string;
  readonly delegateName: string;
  readonly from: string;
  readonly to: string;
  readonly mine: boolean;
}

export interface DelegationInput {
  readonly delegateId: string;
  readonly from: string;
  readonly to: string;
}

export function groupByType(requests: readonly PendingRequest[]): PendingRequestGroup[] {
  const groups = new Map<string, PendingRequest[]>();
  for (const request of requests) {
    const list = groups.get(request.documentType) ?? [];
    list.push(request);
    groups.set(request.documentType, list);
  }
  return [...groups].map(([documentType, items]) => ({ documentType, items }));
}

export function matchingNumber(
  requests: readonly PendingRequest[],
  search: string,
): readonly PendingRequest[] {
  const term = search.trim().toLowerCase();
  return term ? requests.filter((item) => item.number.toLowerCase().includes(term)) : requests;
}
