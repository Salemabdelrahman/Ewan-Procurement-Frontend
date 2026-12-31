import { Routes } from '@angular/router';
import { WorkflowGateway } from '@shared/business/workflow/workflow-gateway';
import { MockWorkflowGateway } from './mock/mock-workflow-gateway';

/** Live catalogue of every shared component: /dev/ui-kit */
export const DEV_ROUTES: Routes = [
  {
    path: 'dev/ui-kit',
    providers: [{ provide: WorkflowGateway, useClass: MockWorkflowGateway }],
    loadChildren: () => import('@features/ui-kit/ui-kit.routes').then((m) => m.UI_KIT_ROUTES),
  },
];
