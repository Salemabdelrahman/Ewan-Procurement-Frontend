import { SessionStore } from '@core/auth/session-store';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { DataTable } from '@shared/ui/data-table/data-table';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { Checkbox } from '@shared/ui/forms/checkbox/checkbox';
import { DateInput } from '@shared/ui/forms/date-input/date-input';
import { Select } from '@shared/ui/forms/select/select';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Paginator } from '@shared/ui/paginator/paginator';
import { ToastService } from '@shared/ui/toast/toast-service';
import { formatDate } from '@shared/utils/format-date';
import { lastResult } from '@shared/utils/last-result';
import { firstValueFrom } from 'rxjs';
import { ReportsGateway } from '../../application/reports-gateway';
import {
  ReportColumn,
  ReportFilters,
  REPORTS,
  ReportRow,
  ReportToggle,
} from '../../domain/reports.model';

@Component({
  selector: 'app-reports-page',
  imports: [
    Button,
    Card,
    Checkbox,
    DataTable,
    DateInput,
    PageHeader,
    Paginator,
    Select,
    TranslocoPipe,
  ],
  templateUrl: './reports-page.html',
  styleUrl: './reports-page.scss',
})
export class ReportsPage {
  readonly report = input<string>();

  private readonly gateway = inject(ReportsGateway);
  private readonly transloco = inject(TranslocoService);
  private readonly toast = inject(ToastService);

  private readonly session = inject(SessionStore);
  protected readonly reports = computed(() =>
    REPORTS.filter(
      (item) => item.key !== 'audit' || this.session.hasPermission('PUR-Reports-Audit'),
    ),
  );
  protected readonly selected = linkedSignal(
    () => this.reports().find((item) => item.key === this.report()) ?? REPORTS[0],
  );
  protected readonly from = signal('');
  protected readonly to = signal('');
  protected readonly toggles = linkedSignal<Readonly<Partial<Record<ReportToggle, boolean>>>>(
    () => {
      this.selected();
      return {};
    },
  );
  protected readonly page = linkedSignal(() => {
    this.filters();
    return 1;
  });
  protected readonly pageSize = signal(20);
  protected readonly exporting = signal(false);

  private readonly filters = computed<ReportFilters>(() => {
    const report = this.selected();
    const filters: Record<string, string | boolean> = {};
    if (report.dateRange && this.from()) {
      filters['fromUtc'] = `${this.from()}T00:00:00Z`;
    }
    if (report.dateRange && this.to()) {
      filters['toUtc'] = `${nextDay(this.to())}T00:00:00Z`;
    }
    for (const toggle of report.toggles ?? []) {
      if (this.toggles()[toggle]) {
        filters[toggle] = true;
      }
    }
    return filters;
  });

  protected readonly data = rxResource({
    params: () => ({
      path: this.selected().path,
      filters: { ...this.filters(), page: this.page(), pageSize: this.pageSize() },
    }),
    stream: ({ params }) => this.gateway.page(params.path, params.filters),
  });
  protected readonly rows = computed(() => (this.data.hasValue() ? this.data.value().items : []));
  protected readonly total = computed(() =>
    this.data.hasValue() ? this.data.value().totalCount : 0,
  );
  protected readonly rowKey = (row: ReportRow): string => JSON.stringify(row);

  protected readonly columns = lastResult((key: string): readonly ColumnDef<ReportRow>[] => {
    const report = REPORTS.find((item) => key.startsWith(`${item.key}|`)) ?? REPORTS[0];
    return report.columns.map((column) => ({
      key: column.field,
      header: this.transloco.translate(`reports.columns.${column.field}`),
      wrap: column.wrap,
      value: (row: ReportRow) => this.text(column, row),
    }));
  });

  protected options(title: string) {
    return this.optionList(title);
  }

  private readonly optionList = lastResult(() =>
    this.reports().map((item) => ({
      value: item.key,
      label: this.transloco.translate(`reports.names.${item.key}`),
    })),
  );

  protected choose(key: string | null): void {
    this.selected.set(REPORTS.find((item) => item.key === key) ?? REPORTS[0]);
  }

  protected toggle(toggle: ReportToggle, checked: boolean): void {
    this.toggles.update((value) => ({ ...value, [toggle]: checked }));
  }

  protected async exportCsv(): Promise<void> {
    this.exporting.set(true);
    try {
      const report = this.selected();
      const file = await firstValueFrom(this.gateway.exportCsv(report.path, this.filters()));
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = `${report.path}.csv`;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch {
      this.toast.error('reports.exportFailed');
    } finally {
      this.exporting.set(false);
    }
  }

  private text(column: ReportColumn, row: ReportRow): string {
    const value = row[column.field];
    if (value === null || value === undefined || value === '') {
      return '—';
    }
    switch (column.kind) {
      case 'date':
        return formatDate(asUtc(String(value)));
      case 'number':
        return Number(value).toLocaleString('en', { maximumFractionDigits: 2 });
      case 'money':
        return `${Number(value).toLocaleString('en', { maximumFractionDigits: 2 })} ${row['currencyCode'] ?? ''}`.trim();
      case 'percent':
        return `${Number(value).toLocaleString('en', { maximumFractionDigits: 1 })}%`;
      case 'flag':
        return this.transloco.translate(value ? 'reports.yes' : 'reports.no');
      case 'enum': {
        const key = `reports.enums.${column.enumKey}.${value}`;
        const label = this.transloco.translate(key);
        return label === key ? String(value) : label;
      }
      default:
        return String(value);
    }
  }
}

function asUtc(value: string): string {
  return /(Z|[+-]\d\d:\d\d)$/.test(value) ? value : `${value}Z`;
}

function nextDay(value: string): string {
  const day = new Date(`${value}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + 1);
  return day.toISOString().slice(0, 10);
}
