import { Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Button } from '@shared/ui/button/button';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Spinner } from '@shared/ui/spinner/spinner';
import { EmptyState } from '@shared/ui/state/empty-state/empty-state';
import { ErrorState } from '@shared/ui/state/error-state/error-state';
import { OrganizationGateway } from '../../application/organization-gateway';
import { localName, OrgUnit } from '../../domain/organization.model';
import { UnitDialog, UnitDialogData } from '../unit-dialog/unit-dialog';
import { UnitNode } from '../unit-node/unit-node';

@Component({
  selector: 'app-units-page',
  imports: [
    Button,
    EmptyState,
    ErrorState,
    PageHeader,
    RouterLink,
    Spinner,
    TranslocoPipe,
    UnitNode,
  ],
  templateUrl: './units-page.html',
  styleUrl: '../styles/organization-page.scss',
})
export class UnitsPage {
  /** Route parameter. */
  readonly companyId = input.required<string>();

  private readonly gateway = inject(OrganizationGateway);
  private readonly dialogs = inject(DialogService);
  private readonly transloco = inject(TranslocoService);

  protected readonly data = rxResource({
    params: () => this.companyId(),
    stream: ({ params }) => this.gateway.units(params),
  });
  protected readonly companyName = computed(() => {
    this.transloco.activeLang();
    const company = this.data.value()?.company;
    return company ? localName(company, this.transloco.getActiveLang()) : '';
  });
  protected readonly crumbs = computed(() => {
    this.transloco.activeLang();
    return [
      { label: this.transloco.translate('nav.organization'), link: '/organization' },
      { label: this.companyName() },
    ];
  });

  /** Without a unit: a new top-level unit. With one: edit it. */
  protected open(unit?: OrgUnit): void {
    this.show({ companyId: this.companyId(), unit });
  }

  protected openChild(parent: OrgUnit): void {
    this.show({
      companyId: this.companyId(),
      parent: { id: parent.id, name: localName(parent, this.transloco.getActiveLang()) },
    });
  }

  private show(data: UnitDialogData): void {
    this.dialogs
      .open<boolean, UnitDialogData>(UnitDialog, { data, size: 'lg', disableClose: true })
      .closed.subscribe((saved) => {
        if (saved) {
          this.data.reload();
        }
      });
  }
}
