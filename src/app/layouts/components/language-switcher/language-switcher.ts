import { Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LanguageService } from '@core/i18n/language-service';
import { Button } from '@shared/ui/button/button';

@Component({
  selector: 'app-language-switcher',
  imports: [Button, TranslocoPipe],
  templateUrl: './language-switcher.html',
})
export class LanguageSwitcher {
  protected readonly language = inject(LanguageService);
}
