import { Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '@shared/ui/button/button';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { Icon } from '@shared/ui/icon/icon';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Tab, Tabs } from '@shared/ui/tabs/tabs';
import { ToastService } from '@shared/ui/toast/toast-service';
import { InventoryGateway } from '../../../application/inventory-gateway';
import { InventoryAccess } from '../../inventory-access';
import { BalancesTab } from '../balances-tab/balances-tab';
import { CorrectionsTab } from '../corrections-tab/corrections-tab';
import { IssuesTab } from '../issues-tab/issues-tab';
import { MovementsTab } from '../movements-tab/movements-tab';
import { OpeningBalanceDialog } from '../opening-balance-dialog/opening-balance-dialog';
import { ReservationsTab } from '../reservations-tab/reservations-tab';
import { ReturnsTab } from '../returns-tab/returns-tab';
import { TransfersTab } from '../transfers-tab/transfers-tab';

@Component({
  selector: 'app-inventory-page',
  imports: [
    BalancesTab,
    Button,
    CorrectionsTab,
    Icon,
    IssuesTab,
    MovementsTab,
    PageHeader,
    ReservationsTab,
    ReturnsTab,
    Tab,
    Tabs,
    TransfersTab,
    TranslocoPipe,
  ],
  templateUrl: './inventory-page.html',
  styleUrl: './inventory-page.scss',
})
export class InventoryPage {
  private readonly gateway = inject(InventoryGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);
  protected readonly canOpenBalances = inject(InventoryAccess).canOpenBalances;

  protected readonly tab = signal<string | null>('balances');
  protected readonly version = signal(0);
  protected readonly summary = rxResource({
    params: () => this.version(),
    stream: () => this.gateway.summary(),
  });

  protected refresh(): void {
    this.version.update((value) => value + 1);
  }

  protected openBalance(): void {
    this.dialogs
      .open<boolean>(OpeningBalanceDialog, { disableClose: true })
      .closed.subscribe((saved) => {
        if (saved) {
          this.toast.success('inventory.opening.saved');
          this.refresh();
        }
      });
  }
}
