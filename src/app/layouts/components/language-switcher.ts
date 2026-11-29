import { Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LanguageService } from '@core/i18n/language-service';
import { Button } from '@shared/ui/button/button';

@Component({
  selector: 'app-language-switcher',
  imports: [Button, TranslocoPipe],
  template: `
    <button
      appButton
      type="button"
      variant="ghost"
      icon="language"
      [attr.lang]="language.other()"
      [attr.aria-label]="'common.switchLanguage' | transloco"
      (click)="language.toggle()"
    >
      {{ language.other() === 'ar' ? 'العربية' : 'English' }}
    </button>
  `,
})
export class LanguageSwitcher {
  protected readonly language = inject(LanguageService);
}
