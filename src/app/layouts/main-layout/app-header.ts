import { Component, computed, inject, input, output } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { SessionService } from '@core/auth/session-service';
import { SessionStore } from '@core/auth/session-store';
import { LanguageService } from '@core/i18n/language-service';
import { Avatar } from '@shared/ui/avatar/avatar';
import { IconButton } from '@shared/ui/button/icon-button';
import { Icon } from '@shared/ui/icon/icon';
import { Menu, MenuItem, MenuTrigger } from '@shared/ui/menu/menu';
import { LanguageSwitcher } from '../components/language-switcher';

@Component({
  selector: 'app-header',
  imports: [
    Avatar,
    Icon,
    IconButton,
    LanguageSwitcher,
    Menu,
    MenuTrigger,
    RouterLink,
    TranslocoPipe,
  ],
  template: `
    <button
      appIconButton
      icon="menu"
      [iconSize]="22"
      [label]="'nav.toggle' | transloco"
      [attr.aria-expanded]="expanded()"
      aria-controls="app-sidebar"
      (click)="toggled.emit()"
    ></button>
    <a class="logo" routerLink="/">
      <img src="assets/images/authlogo.png" [alt]="'common.companyName' | transloco" />
    </a>
    <span class="system">{{ 'common.systemName' | transloco }}</span>
    <span class="spacer"></span>
    <app-language-switcher />
    <button
      class="user"
      type="button"
      [cdkMenuTriggerFor]="menu.template()"
      [attr.aria-label]="'nav.userMenu' | transloco: { name: name() }"
    >
      <app-avatar [name]="name()" />
      <span class="user-name">{{ name() }}</span>
      <app-icon name="chevron-down" [size]="16" />
    </button>
    <app-menu #menu [items]="items()" (selected)="onSelected($event)" />
  `,
  styles: `
    :host {
      display: flex;
      height: var(--header-height);
      align-items: center;
      gap: var(--space-4);
      padding-inline: var(--space-4) var(--space-5);
      border-block-end: 1px solid var(--color-divider);
      background: var(--color-surface);
      box-shadow: 0 2px 12px rgb(0 0 0 / 5%);
    }

    .logo img {
      width: auto;
      height: 2.25rem;
    }

    .system {
      padding-inline-start: var(--space-4);
      border-inline-start: 1px solid var(--color-divider);
      color: var(--color-title);
      font-size: var(--text-lg);
      font-weight: 700;
      white-space: nowrap;
    }

    .spacer {
      flex: 1;
    }

    .user {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      padding: var(--space-1) var(--space-2);
      border: 0;
      border-radius: var(--radius-md);
      background: transparent;
      color: var(--color-text);
      cursor: pointer;
    }

    .user:hover {
      background: var(--color-surface-hover);
    }

    .user-name {
      font-weight: 600;
      white-space: nowrap;
    }

    @media (max-width: 63.99rem) {
      .system,
      .user-name {
        display: none;
      }
    }

    @media (max-width: 30rem) {
      :host {
        gap: var(--space-1);
        padding-inline: var(--space-2);
      }

      .logo {
        min-width: 0;
      }

      .logo img {
        height: auto;
        max-height: 2.25rem;
      }
    }
  `,
})
export class AppHeader {
  readonly expanded = input.required<boolean>();
  readonly toggled = output();

  private readonly session = inject(SessionService);
  private readonly store = inject(SessionStore);
  private readonly language = inject(LanguageService);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);

  protected readonly name = computed(() => {
    const user = this.store.user();
    return (this.language.current() === 'ar' ? user?.nameAr : user?.nameEn) ?? '';
  });
  protected readonly items = computed<MenuItem[]>(() => {
    const lang = this.language.current();
    return [
      { id: 'home', icon: 'home', label: this.transloco.translate('common.home', {}, lang) },
      {
        id: 'logout',
        icon: 'logout',
        label: this.transloco.translate('nav.logout', {}, lang),
        danger: true,
      },
    ];
  });

  protected onSelected(id: string): void {
    if (id === 'logout') {
      this.session.logout();
    } else {
      void this.router.navigateByUrl('/');
    }
  }
}
