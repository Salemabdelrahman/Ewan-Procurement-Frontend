import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { SessionStore } from '@core/auth/session-store';
import { LanguageService } from '@core/i18n/language-service';
import { TranslocoPipe } from '@jsverse/transloco';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { ErrorState } from '@shared/ui/state/error-state/error-state';
import { DashboardGateway } from '../../application/dashboard-gateway';
import { DashboardFigures } from '../../domain/dashboard.model';

interface Tile {
  readonly field: keyof DashboardFigures;
  readonly link: string;
  readonly query?: Readonly<Record<string, string>>;
  readonly permission?: string;
}

const TILES: readonly Tile[] = [
  { field: 'pendingRequisitions', link: '/requisitions' },
  {
    field: 'overdueApprovals',
    link: '/reports',
    query: { report: 'approvals' },
    permission: 'PUR-Reports-View',
  },
  {
    field: 'openPurchaseOrderValue',
    link: '/reports',
    query: { report: 'openOrders' },
    permission: 'PUR-Reports-View',
  },
  {
    field: 'overduePurchaseOrders',
    link: '/reports',
    query: { report: 'openOrders' },
    permission: 'PUR-Reports-View',
  },
  {
    field: 'partiallyReceivedPurchaseOrders',
    link: '/receiving',
    permission: 'PUR-Receiving-View',
  },
  {
    field: 'dueInvoices',
    link: '/reports',
    query: { report: 'supplierAging' },
    permission: 'PUR-Reports-View',
  },
  {
    field: 'unsettledAdvances',
    link: '/reports',
    query: { report: 'advances' },
    permission: 'PUR-Reports-View',
  },
];

@Component({
  selector: 'app-dashboard-page',
  imports: [ErrorState, PageHeader, RouterLink, Skeleton, TranslocoPipe],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.scss',
})
export class DashboardPage {
  private readonly session = inject(SessionStore);
  private readonly user = this.session.user;
  private readonly language = inject(LanguageService).current;
  private readonly gateway = inject(DashboardGateway);

  protected readonly tiles = computed(() =>
    TILES.filter((tile) => !tile.permission || this.session.hasPermission(tile.permission)),
  );
  protected readonly data = rxResource({ stream: () => this.gateway.figures() });

  protected readonly name = computed(() => {
    const user = this.user();
    return (this.language() === 'ar' ? user?.nameAr : user?.nameEn) ?? '';
  });

  protected figure(figures: DashboardFigures, field: keyof DashboardFigures): string {
    return figures[field].toLocaleString('en', { maximumFractionDigits: 2 });
  }
}
