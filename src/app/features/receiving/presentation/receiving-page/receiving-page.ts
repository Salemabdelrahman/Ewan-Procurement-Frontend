import { Component, input, linkedSignal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Tab, Tabs } from '@shared/ui/tabs/tabs';
import { AwaitingTab } from '../awaiting-tab/awaiting-tab';
import { ReceiptsTab } from '../receipts-tab/receipts-tab';
import { ReturnsTab } from '../returns-tab/returns-tab';

@Component({
  selector: 'app-receiving-page',
  imports: [AwaitingTab, PageHeader, ReceiptsTab, ReturnsTab, Tab, Tabs, TranslocoPipe],
  templateUrl: './receiving-page.html',
  styleUrl: './receiving-page.scss',
})
export class ReceivingPage {
  readonly tab = input<string>();

  protected readonly selected = linkedSignal<string | null>(() => this.tab() ?? 'awaiting');
}
