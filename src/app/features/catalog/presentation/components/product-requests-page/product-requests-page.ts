import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { SessionStore } from '@core/auth/session-store';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { ToastService } from '@shared/ui/toast/toast-service';
import { CatalogGateway } from '../../../application/catalog-gateway';
import {
  categoryTree,
  localName,
  ProductRequest,
  REQUEST_STATUS_KEYS,
  REQUEST_STATUSES,
  RequestStatus,
  RequestStatusKey,
} from '../../../domain/catalog.model';
import { CatalogAccess } from '../../catalog-access';
import { formatDateTime } from '../../format-date-time';
import { lastResult } from '../../last-result';
import { REQUEST_STATUS_TONES } from '../../status-tones';
import {
  ProductRequestDialog,
  ProductRequestDialogData,
} from '../product-request-dialog/product-request-dialog';
import {
  RequestReviewDialog,
  RequestReviewDialogData,
  ReviewResult,
} from '../request-review-dialog/request-review-dialog';

type RequestColumn =
  'name' | 'unit' | 'reason' | 'requestedBy' | 'requestedAt' | 'status' | 'actions';

@Component({
  selector: 'app-product-requests-page',
  imports: [Alert, Badge, Button, DataTable, DataTableCell, PageHeader, Select, TranslocoPipe],
  templateUrl: './product-requests-page.html',
  styleUrl: './product-requests-page.scss',
})
export class ProductRequestsPage {
  private readonly gateway = inject(CatalogGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);
  private readonly language = inject(TranslocoService).activeLang;
  private readonly user = inject(SessionStore).user;
  protected readonly canManage = inject(CatalogAccess).canManage;

  /** Pending first, because those are the ones waiting for someone. */
  protected readonly status = signal<RequestStatus | null>(1);
  protected readonly requests = rxResource({
    params: () => ({ status: this.status() }),
    stream: ({ params }) => this.gateway.requests(params.status),
  });
  protected readonly units = rxResource({ stream: () => this.gateway.units() });
  private readonly categories = rxResource({ stream: () => this.gateway.categories() });
  private readonly categoryList = computed(() =>
    this.categories.hasValue() ? this.categories.value() : [],
  );

  protected readonly rows = computed(() => (this.requests.hasValue() ? this.requests.value() : []));
  private readonly unitList = computed(() => (this.units.hasValue() ? this.units.value() : []));
  protected readonly hasUnits = computed(() => this.unitList().length > 0);
  protected readonly statusKeys = REQUEST_STATUS_KEYS;
  protected readonly tones = REQUEST_STATUS_TONES;
  protected readonly rowKey = (row: ProductRequest): string => row.id;

  protected readonly columns = lastResult(
    (headers: Readonly<Record<RequestColumn, string>>): readonly ColumnDef<ProductRequest>[] => [
      { key: 'name', header: headers.name, value: (row) => row.name, wrap: true },
      { key: 'unit', header: headers.unit, value: (row) => this.unitName(row.unitId) },
      { key: 'reason', header: headers.reason, value: (row) => row.reason, wrap: true },
      { key: 'requestedBy', header: headers.requestedBy, value: (row) => row.requestedBy },
      {
        key: 'requestedAt',
        header: headers.requestedAt,
        value: (row) => formatDateTime(row.requestedAt),
      },
      { key: 'status', header: headers.status },
      { key: 'actions', header: headers.actions, align: 'end' },
    ],
  );

  protected readonly statusOptions = lastResult(
    (labels: Readonly<Record<RequestStatusKey, string>>): readonly Option<RequestStatus>[] =>
      REQUEST_STATUSES.map((status) => ({
        value: status,
        label: labels[REQUEST_STATUS_KEYS[status]],
      })),
  );

  /** The server refuses it too; hiding the button saves the user a failed attempt. */
  protected isMine(request: ProductRequest): boolean {
    return request.requestedBy === this.user()?.id;
  }

  protected openCreate(): void {
    const data: ProductRequestDialogData = {
      units: this.unitList(),
      categories: this.categoryList(),
    };
    this.dialogs
      .open<boolean, ProductRequestDialogData>(ProductRequestDialog, { data, disableClose: true })
      .closed.subscribe((saved) => {
        if (saved) {
          this.toast.success('catalog.requests.created');
          this.requests.reload();
        }
      });
  }

  protected openReview(request: ProductRequest): void {
    const category = categoryTree(this.categoryList()).find(
      (node) => node.category.id === request.categoryId,
    );
    const data: RequestReviewDialogData = {
      request,
      unitName: this.unitName(request.unitId),
      categoryName: category?.path ?? '—',
    };
    this.dialogs
      .open<ReviewResult, RequestReviewDialogData>(RequestReviewDialog, {
        data,
        disableClose: true,
      })
      .closed.subscribe((result) => {
        if (result) {
          this.toast.success(
            result === 'approved' ? 'catalog.requests.approved' : 'catalog.requests.rejected',
          );
          this.requests.reload();
        }
      });
  }

  private unitName(unitId: string): string {
    const unit = this.unitList().find((item) => item.id === unitId);
    return unit ? localName(unit, this.language()) : '—';
  }
}
