import { EnvironmentProviders, importProvidersFrom, Provider } from '@angular/core';
import { provideRouter, Routes, withComponentInputBinding } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { PermissionChecker } from '@shared/utils/permission-checker';
import ar from '../../public/i18n/ar.json';
import authAr from '../../public/i18n/auth/ar.json';
import authEn from '../../public/i18n/auth/en.json';
import en from '../../public/i18n/en.json';

/**
 * Real translations (so missing keys show up in tests), a router that accepts any URL
 * and every permission granted.
 */
export function provideTesting(
  lang: 'ar' | 'en' = 'en',
  routes: Routes = [{ path: '**', children: [] }],
): (EnvironmentProviders | Provider)[] {
  return [
    provideRouter(routes, withComponentInputBinding()),
    { provide: PermissionChecker, useValue: { has: () => true } },
    importProvidersFrom(
      TranslocoTestingModule.forRoot({
        langs: { ar: { ...ar, auth: authAr }, en: { ...en, auth: authEn } },
        translocoConfig: { availableLangs: ['ar', 'en'], defaultLang: lang },
        preloadLangs: true,
      }),
    ),
  ];
}
