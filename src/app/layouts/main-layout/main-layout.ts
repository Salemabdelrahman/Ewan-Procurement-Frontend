import { BreakpointObserver } from '@angular/cdk/layout';
import { A11yModule } from '@angular/cdk/a11y';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { IdleTimeoutService } from '@core/auth/idle-timeout-service';
import { LoadingService } from '@core/http/loading-service';
import { ProgressBar } from '@shared/ui/progress-bar/progress-bar';
import { filter, map } from 'rxjs';
import { AppHeader } from './app-header/app-header';
import { Sidebar } from './sidebar/sidebar';

const COLLAPSED_KEY = 'ewan.sidebar.collapsed';

@Component({
  selector: 'app-main-layout',
  imports: [A11yModule, AppHeader, ProgressBar, RouterOutlet, Sidebar, TranslocoPipe],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.scss',
  host: { '(document:keydown.escape)': 'drawerOpen.set(false)' },
})
export class MainLayout {
  protected readonly loading = inject(LoadingService).isLoading;
  protected readonly isSmall = toSignal(
    inject(BreakpointObserver)
      .observe('(max-width: 63.99rem)')
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );
  protected readonly collapsed = signal(readCollapsed());
  protected readonly drawerOpen = signal(false);
  protected readonly expanded = computed(() =>
    this.isSmall() ? this.drawerOpen() : !this.collapsed(),
  );

  constructor() {
    inject(IdleTimeoutService).start();
    const navigation = toSignal(
      inject(Router).events.pipe(filter((event) => event instanceof NavigationEnd)),
    );
    effect(() => {
      navigation();
      this.drawerOpen.set(false);
    });
  }

  protected toggle(): void {
    if (this.isSmall()) {
      this.drawerOpen.update((open) => !open);
    } else {
      this.collapsed.update((collapsed) => !collapsed);
      storeCollapsed(this.collapsed());
    }
  }
}

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === 'true';
  } catch {
    return false;
  }
}

function storeCollapsed(value: boolean): void {
  try {
    localStorage.setItem(COLLAPSED_KEY, String(value));
  } catch {
    // Storage can be blocked; the choice then lasts for this visit only.
  }
}
