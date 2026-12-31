import { Release } from '@core/config/releases';
import { IconName } from '@shared/ui/icon/icon-registry';

export interface NavItem {
  readonly labelKey: string;
  readonly icon: IconName;
  readonly path: string;
  readonly release?: Release;
  readonly permission?: string;
  /** Active only on this exact path, not on the pages below it. */
  readonly exact?: boolean;
}

export interface NavGroup {
  readonly labelKey: string;
  readonly items: readonly NavItem[];
}

/** One entry per backend module. Order follows the life of a request. */
export const NAVIGATION: readonly NavGroup[] = [
  {
    labelKey: 'nav.groups.general',
    items: [
      { labelKey: 'nav.dashboard', icon: 'home', path: '/dashboard' },
      { labelKey: 'nav.requisitions', icon: 'requisition', path: '/requisitions', release: 'R1' },
      {
        labelKey: 'nav.pendingRequests',
        icon: 'approvals',
        path: '/approvals',
        release: 'R1',
        exact: true,
      },
    ],
  },
  {
    labelKey: 'nav.groups.warehouse',
    items: [
      { labelKey: 'nav.warehouses', icon: 'building', path: '/warehouses', release: 'R1' },
      {
        labelKey: 'nav.inventory',
        icon: 'inventory',
        path: '/inventory',
        release: 'R1',
        permission: 'PUR-Inventory-View',
      },
      {
        labelKey: 'nav.receiving',
        icon: 'receiving',
        path: '/receiving',
        release: 'R1',
        permission: 'PUR-Receiving-View',
      },
    ],
  },
  {
    labelKey: 'nav.groups.purchasing',
    items: [
      {
        labelKey: 'nav.procurement',
        icon: 'procurement',
        path: '/procurement',
        release: 'R1',
        permission: 'PUR-Procurement-View',
      },
      { labelKey: 'nav.suppliers', icon: 'supplier', path: '/suppliers', release: 'R1' },
    ],
  },
  {
    labelKey: 'nav.groups.finance',
    items: [
      {
        labelKey: 'nav.finance',
        icon: 'finance',
        path: '/finance',
        release: 'R1',
        permission: 'PUR-Finance-View',
      },
      {
        labelKey: 'nav.custodyAssets',
        icon: 'wallet',
        path: '/custody-assets',
        release: 'R1',
        permission: 'PUR-Custody-View',
      },
      {
        labelKey: 'nav.reporting',
        icon: 'reports',
        path: '/reports',
        release: 'R1',
        permission: 'PUR-Reports-View',
      },
    ],
  },
  {
    labelKey: 'nav.groups.setup',
    items: [
      { labelKey: 'nav.catalog', icon: 'product', path: '/catalog', release: 'R1' },
      {
        labelKey: 'nav.organization',
        icon: 'organization',
        path: '/organization',
        release: 'R1',
        permission: 'admin.organization',
      },
      {
        labelKey: 'nav.workflowDefinitions',
        icon: 'network',
        path: '/approvals/definitions',
        release: 'R1',
        permission: 'PUR-Workflow-Manage',
      },
    ],
  },
];
