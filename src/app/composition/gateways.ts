import { Provider } from '@angular/core';
import { AuthGateway } from '@core/auth/auth-gateway';
import { UnavailableAuthGateway } from '@core/auth/unavailable-auth-gateway';
import { WorkflowApiGateway } from '@features/workflow/infrastructure/workflow-api-gateway';
import { WorkflowGateway } from '@shared/business/workflow/workflow-gateway';

/** Production adapters. Development builds replace this file (see angular.json). */
export const GATEWAY_PROVIDERS: Provider[] = [
  // TODO: replace with the real identity API adapter once its contract is confirmed.
  { provide: AuthGateway, useClass: UnavailableAuthGateway },
  { provide: WorkflowGateway, useClass: WorkflowApiGateway },
];
