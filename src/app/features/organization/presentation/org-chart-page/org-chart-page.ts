import { Component, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Button } from '@shared/ui/button/button';
import { IconButton } from '@shared/ui/button/icon-button/icon-button';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { Icon } from '@shared/ui/icon/icon';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { SearchInput } from '@shared/ui/search-input/search-input';
import { Spinner } from '@shared/ui/spinner/spinner';
import { EmptyState } from '@shared/ui/state/empty-state/empty-state';
import { ErrorState } from '@shared/ui/state/error-state/error-state';
import { localName, OrgUnit } from '../../domain/organization.model';
import { indexTree, initiallyExpanded, searchTree } from '../../domain/org-tree';
import { OrganizationGateway } from '../../application/organization-gateway';
import { ChartNode } from '../chart-node/chart-node';
import { EmployeesDrawer, EmployeesDrawerData } from '../employees-drawer/employees-drawer';

const ZOOM = { min: 0.6, max: 1.4, step: 0.1 };

/** Read-only organization chart with search, expand / collapse, zoom and the employees of a unit. */
@Component({
  selector: 'app-org-chart-page',
  imports: [
    Button,
    ChartNode,
    EmptyState,
    ErrorState,
    Icon,
    IconButton,
    PageHeader,
    RouterLink,
    SearchInput,
    Spinner,
    TranslocoPipe,
  ],
  templateUrl: './org-chart-page.html',
  styleUrl: './org-chart-page.scss',
})
export class OrgChartPage {
  /** Route parameter. */
  readonly companyId = input.required<string>();

  private readonly gateway = inject(OrganizationGateway);
  private readonly dialogs = inject(DialogService);
  private readonly transloco = inject(TranslocoService);

  protected readonly chart = rxResource({
    params: () => this.companyId(),
    stream: ({ params }) => this.gateway.chart(params),
  });
  protected readonly index = computed(() =>
    indexTree(this.chart.value()?.units ?? [], this.chart.value()?.employees ?? []),
  );
  protected readonly expanded = linkedSignal<ReadonlySet<string>>(() =>
    initiallyExpanded(this.index()),
  );
  protected readonly query = signal('');
  protected readonly search = computed(() => searchTree(this.index(), this.query()));
  protected readonly zoom = signal(1);
  protected readonly zoomPercent = computed(() => Math.round(this.zoom() * 100));
  protected readonly selectedId = signal<string | null>(null);

  protected readonly companyName = computed(() => {
    this.transloco.activeLang();
    const company = this.chart.value()?.company;
    return company ? localName(company, this.transloco.getActiveLang()) : '';
  });
  protected readonly crumbs = computed(() => {
    this.transloco.activeLang();
    return [
      { label: this.transloco.translate('nav.organization'), link: '/organization' },
      { label: this.companyName() },
    ];
  });

  constructor() {
    // A new search starts from the top of the results.
    effect(() => {
      this.query();
      this.selectedId.set(null);
    });
  }

  protected toggle(unit: OrgUnit): void {
    this.expanded.update((open) => {
      const next = new Set(open);
      if (!next.delete(unit.id)) {
        next.add(unit.id);
      }
      return next;
    });
  }

  protected expandAll(): void {
    this.expanded.set(new Set(this.index().units.keys()));
  }

  protected collapseAll(): void {
    this.expanded.set(new Set());
  }

  protected zoomBy(direction: 1 | -1): void {
    this.zoom.update((zoom) =>
      Math.min(ZOOM.max, Math.max(ZOOM.min, +(zoom + direction * ZOOM.step).toFixed(2))),
    );
  }

  protected select(unit: OrgUnit): void {
    this.selectedId.set(unit.id);
    this.dialogs
      .drawer<void, EmployeesDrawerData>(EmployeesDrawer, {
        data: {
          unitName: localName(unit, this.transloco.getActiveLang()),
          employees: this.index().employeesOf.get(unit.id) ?? [],
        },
      })
      .closed.subscribe(() => this.selectedId.set(null));
  }
}
