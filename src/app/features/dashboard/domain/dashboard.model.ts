export interface DashboardFigures {
  readonly pendingRequisitions: number;
  readonly openPurchaseOrderValue: number;
  readonly overduePurchaseOrders: number;
  readonly partiallyReceivedPurchaseOrders: number;
  readonly overdueApprovals: number;
  readonly dueInvoices: number;
  readonly unsettledAdvances: number;
}
