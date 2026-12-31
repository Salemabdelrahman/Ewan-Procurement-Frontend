import { Component, input, linkedSignal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Tab, Tabs } from '@shared/ui/tabs/tabs';
import { DemandsTab } from '../demands-tab/demands-tab';
import { OrdersTab } from '../orders-tab/orders-tab';
import { RfqsTab } from '../rfqs-tab/rfqs-tab';

@Component({
  selector: 'app-procurement-page',
  imports: [DemandsTab, OrdersTab, PageHeader, RfqsTab, Tab, Tabs, TranslocoPipe],
  templateUrl: './procurement-page.html',
  styleUrl: './procurement-page.scss',
})
export class ProcurementPage {
  readonly tab = input<string>();

  protected readonly selected = linkedSignal<string | null>(() => this.tab() ?? 'demands');
}
