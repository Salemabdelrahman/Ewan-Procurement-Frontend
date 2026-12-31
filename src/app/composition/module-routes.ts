import { Route, Routes } from '@angular/router';
import { permissionGuard } from '@core/auth/guards';
import { Release, releaseGuard } from '@core/config/releases';

interface ModulePlan {
  readonly path: string;
  readonly titleKey: string;
  readonly release: Release;
  readonly permission?: string;
  /** Set when the module has its own routes; until then a "coming soon" page is shown. */
  readonly load?: () => Promise<Routes>;
}

/** Frontend modules mirror the backend modules (README section 3.2). */
const MODULES: readonly ModulePlan[] = [
  {
    path: 'requisitions',
    titleKey: 'nav.requisitions',
    release: 'R1',
    load: () =>
      import('@features/requisitions/requisitions.routes').then((m) => m.REQUISITION_ROUTES),
  },
  {
    path: 'approvals',
    titleKey: 'nav.pendingRequests',
    release: 'R1',
    load: () => import('@features/workflow/workflow.routes').then((m) => m.WORKFLOW_ROUTES),
  },
  {
    path: 'inventory',
    titleKey: 'nav.inventory',
    release: 'R1',
    permission: 'PUR-Inventory-View',
    load: () => import('@features/inventory/inventory.routes').then((m) => m.INVENTORY_ROUTES),
  },
  {
    path: 'warehouses',
    titleKey: 'nav.warehouses',
    release: 'R1',
    load: () => import('@features/warehouses/warehouses.routes').then((m) => m.WAREHOUSE_ROUTES),
  },
  {
    path: 'suppliers',
    titleKey: 'nav.suppliers',
    release: 'R1',
    load: () => import('@features/suppliers/suppliers.routes').then((m) => m.SUPPLIER_ROUTES),
  },
  {
    path: 'catalog',
    titleKey: 'nav.catalog',
    release: 'R1',
    load: () => import('@features/catalog/catalog.routes').then((m) => m.CATALOG_ROUTES),
  },
  {
    path: 'organization',
    titleKey: 'nav.organization',
    release: 'R1',
    load: () =>
      import('@features/organization/organization.routes').then((m) => m.ORGANIZATION_ROUTES),
  },
  {
    path: 'procurement',
    titleKey: 'nav.procurement',
    release: 'R1',
    permission: 'PUR-Procurement-View',
    load: () =>
      import('@features/procurement/procurement.routes').then((m) => m.PROCUREMENT_ROUTES),
  },
  {
    path: 'receiving',
    titleKey: 'nav.receiving',
    release: 'R1',
    permission: 'PUR-Receiving-View',
    load: () => import('@features/receiving/receiving.routes').then((m) => m.RECEIVING_ROUTES),
  },
  {
    path: 'finance',
    titleKey: 'nav.finance',
    release: 'R1',
    permission: 'PUR-Finance-View',
    load: () => import('@features/finance/finance.routes').then((m) => m.FINANCE_ROUTES),
  },
  {
    path: 'custody-assets',
    titleKey: 'nav.custodyAssets',
    release: 'R1',
    permission: 'PUR-Custody-View',
    load: () => import('@features/custody/custody.routes').then((m) => m.CUSTODY_ROUTES),
  },
  {
    path: 'reports',
    titleKey: 'nav.reporting',
    release: 'R1',
    permission: 'PUR-Reports-View',
    load: () => import('@features/reports/reports.routes').then((m) => m.REPORTS_ROUTES),
  },
];

export const MODULE_ROUTES: Routes = MODULES.map(toRoute);

function toRoute({ path, titleKey, release, permission, load }: ModulePlan): Route {
  const base: Route = {
    path,
    title: titleKey,
    canMatch: [releaseGuard(release)],
    canActivate: permission ? [permissionGuard(permission)] : [],
  };
  return load
    ? { ...base, loadChildren: load }
    : {
        ...base,
        loadComponent: () => import('@shared/ui/status-page/status-page').then((m) => m.StatusPage),
        data: { icon: 'construction', titleKey, messageKey: 'pages.comingSoon' },
      };
}
