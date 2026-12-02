import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';
import { permissionGuard, unsavedChangesGuard } from '@core/auth/guards';

/** Users who may set up workflows. Everybody may act on the requests that wait for them. */
export const WORKFLOW_ADMIN_PERMISSION = 'admin.workflows';

export const WORKFLOW_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('approvals')],
    children: [
      {
        path: '',
        title: 'nav.pendingRequests',
        loadComponent: () =>
          import('./presentation/inbox-page/inbox-page').then((m) => m.InboxPage),
      },
      {
        path: 'definitions',
        title: 'nav.workflowDefinitions',
        canActivate: [permissionGuard(WORKFLOW_ADMIN_PERMISSION)],
        loadComponent: () =>
          import('./presentation/definitions-page/definitions-page').then((m) => m.DefinitionsPage),
      },
      {
        path: 'definitions/new',
        title: 'nav.workflowBuilder',
        canActivate: [permissionGuard(WORKFLOW_ADMIN_PERMISSION)],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () =>
          import('./presentation/definition-builder-page/definition-builder-page').then(
            (m) => m.DefinitionBuilderPage,
          ),
      },
    ],
  },
];
