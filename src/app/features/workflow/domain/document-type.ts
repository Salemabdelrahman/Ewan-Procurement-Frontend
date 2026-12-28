const KNOWN_TYPES: ReadonlySet<string> = new Set(['PurchaseRequisition', 'PurchaseOrder']);

export function documentTypeKey(documentType: string): string {
  return KNOWN_TYPES.has(documentType) ? `approvals.types.${documentType}` : documentType;
}
