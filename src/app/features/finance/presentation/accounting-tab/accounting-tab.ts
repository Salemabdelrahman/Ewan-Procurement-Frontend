import { Can } from '@core/auth/can-directive';
import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { DataTable } from '@shared/ui/data-table/data-table';
import { DataTableCell } from '@shared/ui/data-table/data-table-cell';
import { ColumnDef } from '@shared/ui/data-table/data-table.model';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { ToastService } from '@shared/ui/toast/toast-service';
import { lastResult } from '@shared/utils/last-result';
import { uuid } from '@shared/utils/uuid';
import { FinanceGateway } from '../../application/finance-gateway';
import {
  CREDIT_STATUS,
  CreditNoteItem,
  CreditStep,
  money,
  POSTING_STATUS,
  PostingItem,
  PostingStep,
} from '../../domain/finance.model';
import { actionRunner } from '../run-action';

type PostingColumn = 'source' | 'amount' | 'status' | 'actions';
type CreditColumn = 'number' | 'source' | 'amount' | 'status' | 'actions';

@Component({
  selector: 'app-accounting-tab',
  imports: [Can, Badge, Button, DataTable, DataTableCell, TranslocoPipe],
  templateUrl: './accounting-tab.html',
  styleUrl: '../styles/tab.scss',
})
export class AccountingTab {
  private readonly gateway = inject(FinanceGateway);
  private readonly dialogs = inject(DialogService);

  protected readonly data = rxResource({ stream: () => this.gateway.operations() });
  protected readonly postings = computed(() =>
    this.data.hasValue() ? this.data.value().postings : [],
  );
  protected readonly credits = computed(() =>
    this.data.hasValue() ? this.data.value().creditNotes : [],
  );
  protected readonly postingStatuses = POSTING_STATUS;
  protected readonly creditStatuses = CREDIT_STATUS;
  protected readonly postingKey = (row: PostingItem): string => row.id;
  protected readonly creditKey = (row: CreditNoteItem): string => row.id;
  private readonly runner = actionRunner(inject(ToastService), () => this.data.reload());
  protected readonly busy = this.runner.busy;

  protected readonly postingColumns = lastResult(
    (headers: Readonly<Record<PostingColumn, string>>): readonly ColumnDef<PostingItem>[] => [
      { key: 'source', header: headers.source, wrap: true },
      {
        key: 'amount',
        header: headers.amount,
        value: (row) => money(row.totalDebit, row.currencyCode),
      },
      { key: 'status', header: headers.status, wrap: true },
      { key: 'actions', header: headers.actions, align: 'end', width: '14rem' },
    ],
  );

  protected readonly creditColumns = lastResult(
    (headers: Readonly<Record<CreditColumn, string>>): readonly ColumnDef<CreditNoteItem>[] => [
      { key: 'number', header: headers.number, wrap: true },
      { key: 'source', header: headers.source, wrap: true },
      {
        key: 'amount',
        header: headers.amount,
        value: (row) => money(row.amount, row.currencyCode),
      },
      { key: 'status', header: headers.status },
      { key: 'actions', header: headers.actions, align: 'end', width: '14rem' },
    ],
  );

  protected move(posting: PostingItem, step: PostingStep): Promise<void> {
    return this.runner.run(
      this.gateway.movePosting(posting.id, step),
      `finance.toast.posting.${step}`,
    );
  }

  protected async accept(posting: PostingItem): Promise<void> {
    const reference = await this.dialogs.askReason({
      titleKey: 'finance.accounting.accept',
      labelKey: 'finance.fields.journalReference',
      confirmKey: 'finance.accounting.accept',
    });
    if (reference) {
      await this.runner.run(
        this.gateway.acceptPosting(posting.id, reference),
        'finance.toast.posting.accept',
      );
    }
  }

  protected async fail(posting: PostingItem): Promise<void> {
    const reason = await this.dialogs.askReason({
      titleKey: 'finance.accounting.fail',
      labelKey: 'finance.fields.reason',
      confirmKey: 'finance.accounting.fail',
      tone: 'danger',
    });
    if (reason) {
      await this.runner.run(
        this.gateway.failPosting(posting.id, reason),
        'finance.toast.posting.fail',
      );
    }
  }

  protected review(credit: CreditNoteItem, step: CreditStep): Promise<void> {
    return this.runner.run(
      this.gateway.reviewCredit(credit.id, step),
      `finance.toast.credit.${step}`,
    );
  }

  protected post(credit: CreditNoteItem): Promise<void> {
    return this.runner.run(this.gateway.postCredit(credit.id, uuid()), 'finance.toast.credit.post');
  }
}
