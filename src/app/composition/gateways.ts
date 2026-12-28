import { Provider } from '@angular/core';
import { AuthGateway } from '@core/auth/auth-gateway';
import { AuthApiGateway } from '@features/auth/infrastructure/auth-api-gateway';
import { OrganizationGateway } from '@features/organization/application/organization-gateway';
import { OrganizationApiGateway } from '@features/organization/infrastructure/organization-api-gateway';
import { ApprovalInboxGateway } from '@features/workflow/application/approval-inbox-gateway';
import { WorkflowAdminGateway } from '@features/workflow/application/workflow-admin-gateway';
import { ApprovalInboxApiGateway } from '@features/workflow/infrastructure/approval-inbox-api-gateway';
import { WorkflowAdminApiGateway } from '@features/workflow/infrastructure/workflow-admin-api-gateway';
import { WorkflowApiGateway } from '@features/workflow/infrastructure/workflow-api-gateway';
import { WorkflowGateway } from '@shared/business/workflow/workflow-gateway';

import { CatalogGateway } from '@features/catalog/application/catalog-gateway';
import { CatalogApiGateway } from '@features/catalog/infrastructure/catalog-api-gateway';
import { SupplierGateway } from '@features/suppliers/application/supplier-gateway';
import { SupplierApiGateway } from '@features/suppliers/infrastructure/supplier-api-gateway';
import { WarehouseGateway } from '@features/warehouses/application/warehouse-gateway';
import { WarehouseApiGateway } from '@features/warehouses/infrastructure/warehouse-api-gateway';
import { CustodyGateway } from '@features/custody/application/custody-gateway';
import { CustodyApiGateway } from '@features/custody/infrastructure/custody-api-gateway';
import { FinanceGateway } from '@features/finance/application/finance-gateway';
import { FinanceApiGateway } from '@features/finance/infrastructure/finance-api-gateway';
import { InventoryGateway } from '@features/inventory/application/inventory-gateway';
import { InventoryApiGateway } from '@features/inventory/infrastructure/inventory-api-gateway';
import { ProcurementGateway } from '@features/procurement/application/procurement-gateway';
import { ProcurementApiGateway } from '@features/procurement/infrastructure/procurement-api-gateway';
import { ReceivingGateway } from '@features/receiving/application/receiving-gateway';
import { ReceivingApiGateway } from '@features/receiving/infrastructure/receiving-api-gateway';
import { RequisitionGateway } from '@features/requisitions/application/requisition-gateway';
import { RequisitionApiGateway } from '@features/requisitions/infrastructure/requisition-api-gateway';

/** Production adapters. Development builds replace this file (see angular.json). */
export const GATEWAY_PROVIDERS: Provider[] = [
  { provide: AuthGateway, useClass: AuthApiGateway },
  { provide: WorkflowGateway, useClass: WorkflowApiGateway },
  { provide: ApprovalInboxGateway, useClass: ApprovalInboxApiGateway },
  { provide: WorkflowAdminGateway, useClass: WorkflowAdminApiGateway },
  { provide: OrganizationGateway, useClass: OrganizationApiGateway },
  { provide: CatalogGateway, useClass: CatalogApiGateway },
  { provide: SupplierGateway, useClass: SupplierApiGateway },
  { provide: WarehouseGateway, useClass: WarehouseApiGateway },
  { provide: InventoryGateway, useClass: InventoryApiGateway },
  { provide: RequisitionGateway, useClass: RequisitionApiGateway },
  { provide: ProcurementGateway, useClass: ProcurementApiGateway },
  { provide: ReceivingGateway, useClass: ReceivingApiGateway },
  { provide: FinanceGateway, useClass: FinanceApiGateway },
  { provide: CustodyGateway, useClass: CustodyApiGateway },
];
