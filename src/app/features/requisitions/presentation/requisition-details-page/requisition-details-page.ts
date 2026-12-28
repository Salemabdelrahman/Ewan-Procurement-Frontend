import { Can } from '@core/auth/can-directive';
import { Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { WorkflowGateway } from '@shared/business/workflow/workflow-gateway';
import { WorkflowProgressTimeline } from '@shared/business/workflow/workflow-progress-timeline/workflow-progress-timeline';
import { Alert } from '@shared/ui/alert/alert';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { DataTable } from '@shared/ui/data-table/data-table';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { KeyValue } from '@shared/ui/key-value/key-value';
import { KeyValueList } from '@shared/ui/key-value/key-value-list/key-value-list';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { ErrorState } from '@shared/ui/state/error-state/error-state';
import { ToastService } from '@shared/ui/toast/toast-service';
import { formatDateTime } from '@shared/utils/format-date';
import { lastResult } from '@shared/utils/last-result';
import { uuid } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { RequisitionGateway } from '../../application/requisition-gateway';
import {
  PRIORITY_KEYS,
  RequisitionDetails,
  RequisitionLine,
  STATUS_KEYS,
} from '../../domain/requisition.model';
import { statusTone } from '../../domain/status-tone';
import { notifyFailure } from '../notify-failure';

type Column =
  | 'product'
  | 'requested'
  | 'available'
  | 'reserved'
  | 'issued'
  | 'received'
  | 'demanded'
  | 'cancelled'
  | 'outstanding';

@Component({
  selector: 'app-requisition-details-page',
  imports: [
    Can,
    Alert,
    Badge,
    Button,
    Card,
    DataTable,
    ErrorState,
    KeyValue,
    KeyValueList,
    PageHeader,
    RouterLink,
    Skeleton,
    TranslocoPipe,
    WorkflowProgressTimeline,
  ],
  templateUrl: './requisition-details-page.html',
  styleUrl: './requisition-details-page.scss',
})
export class RequisitionDetailsPage {
  readonly id = input.required<string>();

  private readonly gateway = inject(RequisitionGateway);
  private readonly workflow = inject(WorkflowGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);

  protected readonly statusKeys = STATUS_KEYS;
  protected readonly priorityKeys = PRIORITY_KEYS;
  protected readonly tone = statusTone;
  protected readonly busy = signal(false);
  protected readonly requisition = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.gateway.get(params),
  });
  protected readonly progress = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.workflow.progress(params),
  });
  protected readonly steps = computed(() =>
    this.progress.hasValue() ? this.progress.value() : [],
  );
  protected readonly lines = computed(() =>
    this.requisition.hasValue() ? this.requisition.value().lines : [],
  );
  protected readonly hasReserved = computed(() =>
    this.lines().some((line) => line.reservedQuantity > 0),
  );
  protected readonly rowKey = (row: RequisitionLine): string => row.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<Column, string>>): readonly ColumnDef<RequisitionLine>[] => [
      {
        key: 'product',
        header: headers.product,
        wrap: true,
        value: (row) => `${row.productDescription} (${row.productCode})`,
      },
      {
        key: 'requested',
        header: headers.requested,
        value: (row) => `${row.requestedQuantity} ${row.uomName}`,
      },
      { key: 'available', header: headers.available, value: (row) => row.availableQuantity },
      { key: 'reserved', header: headers.reserved, value: (row) => row.reservedQuantity },
      { key: 'issued', header: headers.issued, value: (row) => row.issuedQuantity },
      { key: 'received', header: headers.received, value: (row) => row.acknowledgedQuantity },
      { key: 'demanded', header: headers.demanded, value: (row) => row.demandedQuantity },
      { key: 'cancelled', header: headers.cancelled, value: (row) => row.cancelledQuantity },
      { key: 'outstanding', header: headers.outstanding, value: (row) => row.outstandingQuantity },
    ],
  );

  protected date(iso: string): string {
    return formatDateTime(iso.endsWith('Z') ? iso : `${iso}Z`);
  }

  protected submit(details: RequisitionDetails): Promise<void> {
    return this.run(async () => {
      await firstValueFrom(this.gateway.submit(details.id, details.revision));
      this.toast.success('requisition.toast.submitted');
    });
  }

  protected allocate(details: RequisitionDetails): Promise<void> {
    return this.run(async () => {
      const result = await firstValueFrom(this.gateway.allocate(details.id, uuid()));
      this.toast.success('requisition.toast.allocated', {
        reserved: result.reservedQuantity,
        shortage: result.shortageQuantity,
      });
    });
  }

  protected async cancel(details: RequisitionDetails, remainder: boolean): Promise<void> {
    const key = remainder ? 'cancelRemainder' : 'withdraw';
    const confirmed = await this.dialogs.confirm({
      titleKey: `requisition.details.${key}`,
      messageKey: `requisition.details.${key}Message`,
      confirmKey: `requisition.details.${key}`,
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    await this.run(async () => {
      await firstValueFrom(this.gateway.cancel(details.id, uuid()));
      this.toast.success('requisition.toast.cancelled');
    });
  }

  private async run(action: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    try {
      await action();
    } catch (error) {
      notifyFailure(this.toast, error);
    } finally {
      this.busy.set(false);
      this.requisition.reload();
      this.progress.reload();
    }
  }
}
