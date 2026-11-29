import { Provider } from '@angular/core';
import { AuthGateway } from '@core/auth/auth-gateway';
import { WorkflowGateway } from '@shared/business/workflow/workflow-gateway';
import { MockAuthGateway } from './mock/mock-auth-gateway';
import { MockWorkflowGateway } from './mock/mock-workflow-gateway';

/** In-memory adapters, so the app can be developed before the backend exists. */
export const GATEWAY_PROVIDERS: Provider[] = [
  { provide: AuthGateway, useClass: MockAuthGateway },
  { provide: WorkflowGateway, useClass: MockWorkflowGateway },
];
