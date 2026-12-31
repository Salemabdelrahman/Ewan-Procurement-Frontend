import { Component, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { formatDateTime } from '@shared/utils/format-date';
import { Alert } from '@shared/ui/alert/alert';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { KeyValue } from '@shared/ui/key-value/key-value';
import { KeyValueList } from '@shared/ui/key-value/key-value-list/key-value-list';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { ErrorState } from '@shared/ui/state/error-state/error-state';
import { ToastService } from '@shared/ui/toast/toast-service';
import { firstValueFrom } from 'rxjs';
import { SupplierGateway } from '../../../application/supplier-gateway';
import {
  localCategory,
  localName,
  SettableSupplierStatus,
  Supplier,
  SUPPLIER_STATUS_KEYS,
} from '../../../domain/supplier.model';
import { SUPPLIER_STATUS_TONES } from '../../status-tones';
import { SupplierAccess } from '../../supplier-access';
import { SupplierActions } from '../../supplier-actions';
import { SupplierBankCard } from '../supplier-bank-card/supplier-bank-card';
import { SupplierDocumentsCard } from '../supplier-documents-card/supplier-documents-card';
import { SupplierProductsCard } from '../supplier-products-card/supplier-products-card';
import {
  SupplierTermsDialog,
  SupplierTermsDialogData,
} from '../supplier-terms-dialog/supplier-terms-dialog';

@Component({
  selector: 'app-supplier-details-page',
  imports: [
    Alert,
    Badge,
    Button,
    Card,
    ErrorState,
    KeyValue,
    KeyValueList,
    PageHeader,
    Skeleton,
    SupplierBankCard,
    SupplierDocumentsCard,
    SupplierProductsCard,
    TranslocoPipe,
  ],
  templateUrl: './supplier-details-page.html',
  styleUrl: './supplier-details-page.scss',
})
export class SupplierDetailsPage {
  readonly id = input.required<string>();

  private readonly gateway = inject(SupplierGateway);
  private readonly actions = inject(SupplierActions);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);
  protected readonly language = inject(TranslocoService).activeLang;
  protected readonly canManage = inject(SupplierAccess).canManage;

  protected readonly saving = signal(false);
  protected readonly supplier = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.gateway.supplier(params),
  });
  protected readonly statusKeys = SUPPLIER_STATUS_KEYS;
  protected readonly tones = SUPPLIER_STATUS_TONES;

  protected name(supplier: Supplier): string {
    return localName(supplier, this.language());
  }

  protected category(supplier: Supplier): string {
    return localCategory(supplier, this.language());
  }

  protected dateTime(iso: string | null): string {
    return iso ? formatDateTime(iso) : '—';
  }

  protected days(value: number | null): string {
    return value === null ? '—' : String(value);
  }

  protected async changeStatus(supplier: Supplier, status: SettableSupplierStatus): Promise<void> {
    this.saving.set(true);
    if (await this.actions.setStatus(supplier, status)) {
      this.supplier.reload();
    }
    this.saving.set(false);
  }

  protected async refreshFromHr(supplier: Supplier): Promise<void> {
    this.saving.set(true);
    try {
      this.supplier.set(await firstValueFrom(this.gateway.refreshFromHr(supplier.id)));
      this.toast.success('suppliers.hr.refreshed');
    } catch (error) {
      const failure = mapHttpError(error);
      if (failure.detail) {
        this.toast.show({ tone: 'danger', text: failure.detail });
      } else {
        this.toast.error(failure.messageKey);
      }
    } finally {
      this.saving.set(false);
    }
  }

  protected openTerms(supplier: Supplier): void {
    const data: SupplierTermsDialogData = { supplierId: supplier.id, terms: supplier.terms };
    this.dialogs
      .open<boolean, SupplierTermsDialogData>(SupplierTermsDialog, { data, disableClose: true })
      .closed.subscribe((saved) => {
        if (saved) {
          this.toast.success('suppliers.terms.saved');
          this.supplier.reload();
        }
      });
  }
}
