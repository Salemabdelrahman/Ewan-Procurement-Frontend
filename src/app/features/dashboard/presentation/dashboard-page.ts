import { Component, computed, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { SessionStore } from '@core/auth/session-store';
import { LanguageService } from '@core/i18n/language-service';
import { Card } from '@shared/ui/card/card';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { EmptyState } from '@shared/ui/state/empty-state';

/** Home page. The indicators of Phase 9 replace the placeholder when their API exists. */
@Component({
  selector: 'app-dashboard-page',
  imports: [Card, EmptyState, PageHeader, TranslocoPipe],
  template: `
    <app-page-header
      [heading]="'dashboard.welcome' | transloco: { name: name() }"
      [subheading]="'dashboard.subtitle' | transloco"
    />
    <app-card>
      <app-empty-state
        icon="reports"
        [heading]="'dashboard.emptyTitle' | transloco"
        [message]="'dashboard.emptyMessage' | transloco"
      />
    </app-card>
  `,
})
export class DashboardPage {
  private readonly user = inject(SessionStore).user;
  private readonly language = inject(LanguageService).current;

  protected readonly name = computed(() => {
    const user = this.user();
    return (this.language() === 'ar' ? user?.nameAr : user?.nameEn) ?? '';
  });
}
