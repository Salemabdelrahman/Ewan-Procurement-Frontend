import { Provider } from '@angular/core';
import { AuthGateway } from '@core/auth/auth-gateway';
import { UnavailableAuthGateway } from '@core/auth/unavailable-auth-gateway';
import { OrganizationGateway } from '@features/organization/application/organization-gateway';
import { OrganizationApiGateway } from '@features/organization/infrastructure/organization-api-gateway';
import { ApprovalInboxGateway } from '@features/workflow/application/approval-inbox-gateway';
import { WorkflowAdminGateway } from '@features/workflow/application/workflow-admin-gateway';
import { ApprovalInboxApiGateway } from '@features/workflow/infrastructure/approval-inbox-api-gateway';
import { WorkflowAdminApiGateway } from '@features/workflow/infrastructure/workflow-admin-api-gateway';
import { WorkflowApiGateway } from '@features/workflow/infrastructure/workflow-api-gateway';
import { WorkflowGateway } from '@shared/business/workflow/workflow-gateway';

/** Production adapters. Development builds replace this file (see angular.json). */
export const GATEWAY_PROVIDERS: Provider[] = [
  // TODO: replace with the real identity API adapter once its contract is confirmed.
  { provide: AuthGateway, useClass: UnavailableAuthGateway },
  { provide: WorkflowGateway, useClass: WorkflowApiGateway },
  { provide: ApprovalInboxGateway, useClass: ApprovalInboxApiGateway },
  { provide: WorkflowAdminGateway, useClass: WorkflowAdminApiGateway },
  { provide: OrganizationGateway, useClass: OrganizationApiGateway },
];
