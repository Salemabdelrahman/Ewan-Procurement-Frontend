import { InventoryQueues, TransferStatusId } from '../domain/inventory-operations.model';
import { OperationsDto, StockItemDto } from './inventory.dto';

const toItem = (dto: StockItemDto) => ({
  warehouseName: dto.warehouseName,
  productId: dto.productId,
  productCode: dto.productCode,
  productName: dto.productName,
  unit: dto.unitCode,
  lotNumber: dto.lotNumber,
});

export function toQueues(dto: OperationsDto): InventoryQueues {
  return {
    transfers: dto.transfers.map((transfer) => ({
      id: transfer.transferId,
      sourceName: transfer.sourceWarehouseName,
      destinationName: transfer.destinationWarehouseName,
      status: transfer.status as TransferStatusId,
      canDispatch: transfer.canDispatch,
      canReceive: transfer.canReceive,
      canCancel: transfer.canCancel,
      lines: transfer.lines.map((line) => ({
        productName: line.productName,
        unit: line.unitCode,
        lotNumber: line.lotNumber,
        quantity: line.quantity,
      })),
    })),
    adjustments: dto.adjustments.map((row) => ({
      ...toItem(row),
      id: row.adjustmentId,
      current: row.currentQuantity,
      delta: row.quantityDelta,
      reasonCode: row.reasonCode,
      reason: row.reason,
      requestedBy: row.requestedByName,
      canReview: row.canReview,
      requestedAt: row.requestedAtUtc,
    })),
    counts: dto.counts.map((row) => ({
      ...toItem(row),
      id: row.stockCountId,
      expected: row.expectedQuantity,
      current: row.currentQuantity,
      counted: row.countedQuantity,
      variance: row.varianceQuantity,
      reason: row.reason,
      countedBy: row.countedByName,
      canReview: row.canReview,
      countedAt: row.countedAtUtc,
    })),
    returns: dto.returns.map((row) => ({
      ...toItem(row),
      id: row.stockReturnId,
      quantity: row.quantity,
      reason: row.reason,
      requestedBy: row.requestedByName,
      canReview: row.canReview,
      requestedAt: row.requestedAtUtc,
    })),
    returnable: dto.returnableIssueLines.map((row) => ({
      ...toItem(row),
      issueLineId: row.stockIssueLineId,
      issued: row.issuedQuantity,
      returned: row.returnedQuantity,
      returnable: row.returnableQuantity,
      acknowledgedAt: row.acknowledgedAtUtc,
    })),
  };
}
