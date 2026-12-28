import { Component, input, linkedSignal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Tab, Tabs } from '@shared/ui/tabs/tabs';
import { AdvancesTab } from '../advances-tab/advances-tab';
import { AssetsTab } from '../assets-tab/assets-tab';

@Component({
  selector: 'app-custody-page',
  imports: [AdvancesTab, AssetsTab, PageHeader, Tab, Tabs, TranslocoPipe],
  templateUrl: './custody-page.html',
  styleUrl: './custody-page.scss',
})
export class CustodyPage {
  readonly tab = input<string>();

  protected readonly selected = linkedSignal<string | null>(() => this.tab() ?? 'advances');
}
