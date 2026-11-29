import { booleanAttribute, Component, computed, inject, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { SessionStore } from '@core/auth/session-store';
import { ENABLED_RELEASES } from '@core/config/releases';
import { Icon } from '@shared/ui/icon/icon';
import { NavItem, NAVIGATION } from './navigation';

@Component({
  selector: 'app-sidebar',
  imports: [Icon, RouterLink, RouterLinkActive, TranslocoPipe],
  template: `
    <nav [attr.aria-label]="'nav.label' | transloco">
      @for (group of groups(); track group.labelKey) {
        <p class="group">{{ group.labelKey | transloco }}</p>
        <ul>
          @for (item of group.items; track item.path) {
            <li>
              <a
                class="link"
                routerLinkActive="active"
                ariaCurrentWhenActive="page"
                [routerLink]="item.path"
                [title]="collapsed() ? (item.labelKey | transloco) : ''"
              >
                <app-icon [name]="item.icon" [size]="20" />
                <span class="label">{{ item.labelKey | transloco }}</span>
              </a>
            </li>
          }
        </ul>
      }
    </nav>
  `,
  styleUrl: './sidebar.scss',
  host: { '[class.collapsed]': 'collapsed()' },
})
export class Sidebar {
  readonly collapsed = input(false, { transform: booleanAttribute });

  private readonly store = inject(SessionStore);
  private readonly releases = inject(ENABLED_RELEASES);

  protected readonly groups = computed(() =>
    NAVIGATION.map((group) => ({
      ...group,
      items: group.items.filter((item) => this.isVisible(item)),
    })).filter((group) => group.items.length > 0),
  );

  private isVisible(item: NavItem): boolean {
    return (
      (!item.release || this.releases.includes(item.release)) &&
      (!item.permission || this.store.hasPermission(item.permission))
    );
  }
}
