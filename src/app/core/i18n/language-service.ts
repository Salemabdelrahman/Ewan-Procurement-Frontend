import { Directionality } from '@angular/cdk/bidi';
import { computed, DOCUMENT, inject, Injectable, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';

export type AppLanguage = 'ar' | 'en';

export const LANGUAGES: readonly AppLanguage[] = ['ar', 'en'];
export const DEFAULT_LANGUAGE: AppLanguage = 'ar';
const STORAGE_KEY = 'ewan.language';

/** Language and direction of the whole application (`<html lang dir>`, Transloco and the CDK). */
@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly transloco = inject(TranslocoService);
  private readonly directionality = inject(Directionality);
  private readonly document = inject(DOCUMENT);
  private readonly state = signal<AppLanguage>(DEFAULT_LANGUAGE);

  readonly current = this.state.asReadonly();
  readonly direction = computed(() => (this.state() === 'ar' ? 'rtl' : 'ltr'));
  readonly other = computed<AppLanguage>(() => (this.state() === 'ar' ? 'en' : 'ar'));

  /** Called once before the first render, so no screen flashes in the wrong language. */
  init(): Promise<void> {
    return this.use(this.stored());
  }

  toggle(): Promise<void> {
    return this.use(this.other());
  }

  async use(language: AppLanguage): Promise<void> {
    try {
      await firstValueFrom(this.transloco.load(language));
    } catch (error) {
      // The app still starts; texts show their keys until the file can be loaded.
      console.error(`Could not load "${language}" translations`, error);
    }
    this.transloco.setActiveLang(language);
    this.state.set(language);

    const root = this.document.documentElement;
    root.lang = language;
    root.dir = this.direction();
    this.directionality.valueSignal.set(this.direction());
    this.directionality.change.emit(this.direction());
    this.store(language);
  }

  private stored(): AppLanguage {
    try {
      const value = localStorage.getItem(STORAGE_KEY);
      return LANGUAGES.find((language) => language === value) ?? DEFAULT_LANGUAGE;
    } catch {
      return DEFAULT_LANGUAGE;
    }
  }

  private store(language: AppLanguage): void {
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Storage can be blocked; the choice then lasts for this visit only.
    }
  }
}
