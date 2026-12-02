import { Component, computed, inject, input, output } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { SessionService } from '@core/auth/session-service';
import { SessionStore } from '@core/auth/session-store';
import { LanguageService } from '@core/i18n/language-service';
import { Avatar } from '@shared/ui/avatar/avatar';
import { IconButton } from '@shared/ui/button/icon-button/icon-button';
import { Icon } from '@shared/ui/icon/icon';
import { Menu, MenuItem, MenuTrigger } from '@shared/ui/menu/menu';
import { LanguageSwitcher } from '../../components/language-switcher/language-switcher';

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
  templateUrl: './app-header.html',
  styleUrl: './app-header.scss',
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
