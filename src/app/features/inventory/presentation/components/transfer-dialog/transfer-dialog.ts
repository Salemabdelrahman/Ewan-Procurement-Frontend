import { DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { NumberInput } from '@shared/ui/forms/number-input/number-input';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { uniqueId, uuid } from '@shared/utils/uuid';
import { firstValueFrom, of } from 'rxjs';
import { InventoryGateway } from '../../../application/inventory-gateway';
import { FailureMessage, toFailureMessage } from '../../failure-message';

interface DraftLine {
  readonly key: number;
  readonly balanceId: string | null;
  readonly quantity: number | null;
}

const SOURCE_PAGE_SIZE = 200;

@Component({
  selector: 'app-transfer-dialog',
  imports: [Alert, Button, DialogShell, NumberInput, Select, TranslocoPipe],
  templateUrl: './transfer-dialog.html',
  styleUrl: './transfer-dialog.scss',
})
export class TransferDialog {
  private readonly gateway = inject(InventoryGateway);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  private readonly operationKey = uuid();
  private nextKey = 1;

  protected readonly formId = uniqueId('transfer-form');
  protected readonly saving = signal(false);
  protected readonly submitted = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);
  protected readonly sourceId = signal<string | null>(null);
  protected readonly destinationId = signal<string | null>(null);
  protected readonly locationId = signal<string | null>(null);
  protected readonly lines = signal<readonly DraftLine[]>([
    { key: 0, balanceId: null, quantity: null },
  ]);

  protected readonly warehouses = rxResource({ stream: () => this.gateway.warehouses() });
  protected readonly balances = rxResource({
    params: () => this.sourceId(),
    stream: ({ params }) =>
      params
        ? this.gateway.balances({
            search: '',
            warehouseId: params,
            availableOnly: true,
            page: 1,
            pageSize: SOURCE_PAGE_SIZE,
          })
        : of({ items: [], page: 1, pageSize: SOURCE_PAGE_SIZE, totalCount: 0 }),
  });

  private readonly allWarehouses = computed(() =>
    this.warehouses.hasValue() ? this.warehouses.value() : [],
  );
  private readonly sources = computed(() =>
    this.balances.hasValue() ? this.balances.value().items : [],
  );
  protected readonly warehouseOptions = computed((): readonly Option<string>[] =>
    this.allWarehouses().map((item) => ({
      value: item.id,
      label: item.name,
      description: item.code,
    })),
  );
  protected readonly destinationOptions = computed(() =>
    this.warehouseOptions().filter((item) => item.value !== this.sourceId()),
  );
  protected readonly locationOptions = computed((): readonly Option<string>[] => {
    const destination = this.allWarehouses().find((item) => item.id === this.destinationId());
    return (destination?.locations ?? []).map((item) => ({
      value: item.id,
      label: item.name,
      description: item.code,
    }));
  });
  protected readonly balanceOptions = computed((): readonly Option<string>[] =>
    this.sources().map((item) => ({
      value: item.id,
      label: item.productName,
      description: [item.productCode, item.lotNumber, `${item.available} ${item.unit}`]
        .filter(Boolean)
        .join(' · '),
    })),
  );

  protected changeSource(id: string | null): void {
    if (id === this.sourceId()) {
      return;
    }
    this.sourceId.set(id);
    if (id === this.destinationId()) {
      this.changeDestination(null);
    }
    this.lines.set([{ key: this.nextKey++, balanceId: null, quantity: null }]);
  }

  protected changeDestination(id: string | null): void {
    if (id === this.destinationId()) {
      return;
    }
    this.destinationId.set(id);
    this.locationId.set(null);
  }

  protected available(line: DraftLine): number | null {
    return this.sources().find((item) => item.id === line.balanceId)?.available ?? null;
  }

  protected unit(line: DraftLine): string {
    return this.sources().find((item) => item.id === line.balanceId)?.unit ?? '';
  }

  protected problem(line: DraftLine): 'incomplete' | 'tooMuch' | 'duplicate' | null {
    if (!line.balanceId || line.quantity === null || line.quantity <= 0) {
      return 'incomplete';
    }
    if (line.quantity > (this.available(line) ?? 0)) {
      return 'tooMuch';
    }
    return this.lines().filter((item) => item.balanceId === line.balanceId).length > 1
      ? 'duplicate'
      : null;
  }

  protected add(): void {
    this.lines.update((lines) => [
      ...lines,
      { key: this.nextKey++, balanceId: null, quantity: null },
    ]);
  }

  protected remove(key: number): void {
    this.lines.update((lines) => lines.filter((item) => item.key !== key));
  }

  protected change(key: number, patch: Partial<DraftLine>): void {
    this.lines.update((lines) =>
      lines.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    );
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    this.submitted.set(true);
    const source = this.sourceId();
    const destination = this.destinationId();
    const lines = this.lines();
    if (this.saving() || !source || !destination || lines.some((line) => this.problem(line))) {
      return;
    }
    this.saving.set(true);
    this.failure.set(null);
    try {
      await firstValueFrom(
        this.gateway.createTransfer({
          sourceWarehouseId: source,
          destinationWarehouseId: destination,
          destinationLocationId: this.locationId(),
          lines: lines.map((line) => ({
            balanceId: line.balanceId ?? '',
            quantity: line.quantity ?? 0,
          })),
          operationKey: this.operationKey,
        }),
      );
      this.ref.close(true);
    } catch (error) {
      this.failure.set(toFailureMessage(mapHttpError(error)));
    } finally {
      this.saving.set(false);
    }
  }
}
