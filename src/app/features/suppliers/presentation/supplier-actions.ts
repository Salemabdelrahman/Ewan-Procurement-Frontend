import { inject, Injectable } from '@angular/core';
import { mapHttpError } from '@core/errors/map-http-error';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { ToastService } from '@shared/ui/toast/toast-service';
import { firstValueFrom, Observable } from 'rxjs';
import { SupplierGateway } from '../application/supplier-gateway';
import {
  BankChange,
  Qualification,
  SettableSupplierStatus,
  Supplier,
} from '../domain/supplier.model';

@Injectable({ providedIn: 'root' })
export class SupplierActions {
  private readonly gateway = inject(SupplierGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);

  async setStatus(supplier: Supplier, status: SettableSupplierStatus): Promise<boolean> {
    if (status !== 2) {
      const confirmed = await this.dialogs.confirm({
        titleKey: status === 3 ? 'suppliers.status.holdTitle' : 'suppliers.status.deactivateTitle',
        messageKey:
          status === 3 ? 'suppliers.status.holdMessage' : 'suppliers.status.deactivateMessage',
        params: { code: supplier.code },
        confirmKey: status === 3 ? 'suppliers.status.hold' : 'suppliers.status.deactivate',
        tone: 'warning',
      });
      if (!confirmed) {
        return false;
      }
    }
    return this.save(
      this.gateway.setStatus(supplier.id, status),
      status === 2 ? 'suppliers.status.activated' : 'suppliers.status.changed',
    );
  }

  async approveBankChange(change: BankChange): Promise<boolean> {
    const confirmed = await this.dialogs.confirm({
      titleKey: 'suppliers.bank.approveTitle',
      messageKey: 'suppliers.bank.approveMessage',
      params: { iban: change.maskedIban, supplier: change.supplierName },
      confirmKey: 'suppliers.bank.approve',
      tone: 'warning',
    });
    return (
      confirmed && this.save(this.gateway.approveBankChange(change.id), 'suppliers.bank.approved')
    );
  }

  async rejectBankChange(change: BankChange): Promise<boolean> {
    const reason = await this.dialogs.askReason({
      titleKey: 'suppliers.bank.rejectTitle',
      messageKey: 'suppliers.bank.rejectMessage',
      params: { iban: change.maskedIban },
      confirmKey: 'suppliers.bank.reject',
      tone: 'danger',
    });
    return (
      reason !== null &&
      this.save(this.gateway.rejectBankChange(change.id, reason), 'suppliers.bank.rejected')
    );
  }

  async reviewQualification(item: Qualification, approve: boolean): Promise<boolean> {
    if (!approve) {
      const confirmed = await this.dialogs.confirm({
        titleKey: 'suppliers.products.rejectTitle',
        messageKey: 'suppliers.products.rejectMessage',
        params: { product: item.productCode, supplier: item.supplierCode },
        confirmKey: 'suppliers.products.reject',
        tone: 'danger',
      });
      if (!confirmed) {
        return false;
      }
    }
    return this.save(
      approve
        ? this.gateway.approveQualification(item.id)
        : this.gateway.rejectQualification(item.id),
      approve ? 'suppliers.products.approved' : 'suppliers.products.rejected',
    );
  }

  private async save(request: Observable<unknown>, successKey: string): Promise<boolean> {
    try {
      await firstValueFrom(request);
      this.toast.success(successKey);
      return true;
    } catch (error) {
      const failure = mapHttpError(error);
      if (failure.detail) {
        this.toast.show({ tone: 'danger', text: failure.detail });
      } else {
        this.toast.error(failure.messageKey);
      }
      return false;
    }
  }
}
