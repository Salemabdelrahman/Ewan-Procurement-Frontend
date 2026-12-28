import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { formatDateTime } from '@shared/utils/format-date';
import { lastResult } from '@shared/utils/last-result';
import { ProcurementGateway } from '../../application/procurement-gateway';
import { asUtc, RFQ_STATUS, RfqSummary } from '../../domain/procurement.model';

type Column = 'number' | 'closes' | 'counts' | 'status' | 'actions';

@Component({
  selector: 'app-rfqs-tab',
  imports: [Badge, Button, DataTable, DataTableCell, RouterLink, TranslocoPipe],
  templateUrl: './rfqs-tab.html',
  styleUrl: '../styles/tab.scss',
})
export class RfqsTab {
  private readonly gateway = inject(ProcurementGateway);

  protected readonly rfqs = rxResource({ stream: () => this.gateway.rfqs() });
  protected readonly rows = computed(() => (this.rfqs.hasValue() ? this.rfqs.value() : []));
  protected readonly statuses = RFQ_STATUS;
  protected readonly rowKey = (row: RfqSummary): string => row.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<Column, string>>): readonly ColumnDef<RfqSummary>[] => [
      { key: 'number', header: headers.number, wrap: true },
      { key: 'closes', header: headers.closes },
      { key: 'counts', header: headers.counts, wrap: true },
      { key: 'status', header: headers.status },
      { key: 'actions', header: headers.actions, align: 'end', width: '8rem' },
    ],
  );

  protected date(iso: string): string {
    return formatDateTime(asUtc(iso));
  }
}
