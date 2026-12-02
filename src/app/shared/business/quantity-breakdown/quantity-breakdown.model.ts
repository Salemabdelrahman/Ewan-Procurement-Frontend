/** Every quantity of a requisition line. They are different facts and are never merged. */
export interface LineQuantities {
  readonly requested: number;
  readonly reserved: number;
  readonly issued: number;
  readonly purchaseDemand: number;
  readonly onOrder: number;
  readonly received: number;
  readonly cancelled: number;
}

/** Outstanding = Requested - Issued - Cancelled. On-order quantity is not delivered, so it stays. */
export function outstandingQuantity(line: LineQuantities): number {
  return Math.max(0, line.requested - line.issued - line.cancelled);
}
