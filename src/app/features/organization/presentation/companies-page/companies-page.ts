import { Component, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Can } from '@core/auth/can-directive';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { IconButton } from '@shared/ui/button/icon-button/icon-button';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { Icon } from '@shared/ui/icon/icon';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Spinner } from '@shared/ui/spinner/spinner';
import { EmptyState } from '@shared/ui/state/empty-state/empty-state';
import { ErrorState } from '@shared/ui/state/error-state/error-state';
import { OrganizationGateway } from '../../application/organization-gateway';
import { Company, localName } from '../../domain/organization.model';
import {
  CompanyAccessDialog,
  CompanyAccessDialogData,
} from '../company-access-dialog/company-access-dialog';
import { CompanyDialog, CompanyDialogData } from '../company-dialog/company-dialog';

@Component({
  selector: 'app-companies-page',
  imports: [
    Badge,
    Button,
    Can,
    EmptyState,
    ErrorState,
    Icon,
    IconButton,
    PageHeader,
    RouterLink,
    Spinner,
    TranslocoPipe,
  ],
  templateUrl: './companies-page.html',
  styleUrls: ['../styles/organization-page.scss', '../styles/entity-card.scss'],
})
export class CompaniesPage {
  private readonly gateway = inject(OrganizationGateway);
  private readonly dialogs = inject(DialogService);
  private readonly language = inject(TranslocoService).activeLang;

  protected readonly companies = rxResource({ stream: () => this.gateway.companies() });

  protected name(company: Company): string {
    return localName(company, this.language());
  }

  protected other(company: Company): string {
    return this.language() === 'en' ? company.nameAr : company.nameEn;
  }

  protected openAccess(company: Company): void {
    this.dialogs.open<boolean, CompanyAccessDialogData>(CompanyAccessDialog, {
      data: { companyId: company.id, companyName: this.name(company) },
      disableClose: true,
    });
  }

  protected open(company?: Company): void {
    this.dialogs
      .open<boolean, CompanyDialogData>(CompanyDialog, { data: { company }, disableClose: true })
      .closed.subscribe((saved) => {
        if (saved) {
          this.companies.reload();
        }
      });
  }
}
