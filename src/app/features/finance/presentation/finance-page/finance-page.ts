import { Component, input, linkedSignal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Tab, Tabs } from '@shared/ui/tabs/tabs';
import { AccountingTab } from '../accounting-tab/accounting-tab';
import { InvoicesTab } from '../invoices-tab/invoices-tab';
import { PaymentsTab } from '../payments-tab/payments-tab';

@Component({
  selector: 'app-finance-page',
  imports: [AccountingTab, InvoicesTab, PageHeader, PaymentsTab, Tab, Tabs, TranslocoPipe],
  templateUrl: './finance-page.html',
  styleUrl: './finance-page.scss',
})
export class FinancePage {
  readonly tab = input<string>();

  protected readonly selected = linkedSignal<string | null>(() => this.tab() ?? 'invoices');
}
