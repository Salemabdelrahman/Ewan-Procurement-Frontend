import { EnvironmentProviders, importProvidersFrom, Provider } from '@angular/core';
import { provideRouter, Routes, withComponentInputBinding } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { PermissionChecker } from '@shared/utils/permission-checker';
import ar from '../../public/i18n/ar.json';
import authAr from '../../public/i18n/auth/ar.json';
import authEn from '../../public/i18n/auth/en.json';
import en from '../../public/i18n/en.json';
import approvalsAr from '../../public/i18n/approvals/ar.json';
import approvalsEn from '../../public/i18n/approvals/en.json';
import catalogAr from '../../public/i18n/catalog/ar.json';
import catalogEn from '../../public/i18n/catalog/en.json';
import organizationAr from '../../public/i18n/organization/ar.json';
import organizationEn from '../../public/i18n/organization/en.json';
import suppliersAr from '../../public/i18n/suppliers/ar.json';
import suppliersEn from '../../public/i18n/suppliers/en.json';
import custodyAr from '../../public/i18n/custody/ar.json';
import custodyEn from '../../public/i18n/custody/en.json';
import reportsAr from '../../public/i18n/reports/ar.json';
import reportsEn from '../../public/i18n/reports/en.json';
import financeAr from '../../public/i18n/finance/ar.json';
import financeEn from '../../public/i18n/finance/en.json';
import inventoryAr from '../../public/i18n/inventory/ar.json';
import inventoryEn from '../../public/i18n/inventory/en.json';
import procurementAr from '../../public/i18n/procurement/ar.json';
import procurementEn from '../../public/i18n/procurement/en.json';
import receivingAr from '../../public/i18n/receiving/ar.json';
import receivingEn from '../../public/i18n/receiving/en.json';
import requisitionsAr from '../../public/i18n/requisition/ar.json';
import requisitionsEn from '../../public/i18n/requisition/en.json';
import warehousesAr from '../../public/i18n/warehouses/ar.json';
import warehousesEn from '../../public/i18n/warehouses/en.json';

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
        langs: {
          ar: {
            ...ar,
            auth: authAr,
            approvals: approvalsAr,
            organization: organizationAr,
            catalog: catalogAr,
            suppliers: suppliersAr,
            warehouses: warehousesAr,
            inventory: inventoryAr,
            requisition: requisitionsAr,
            procurement: procurementAr,
            receiving: receivingAr,
            finance: financeAr,
            reports: reportsAr,
            custody: custodyAr,
          },
          en: {
            ...en,
            auth: authEn,
            approvals: approvalsEn,
            organization: organizationEn,
            catalog: catalogEn,
            suppliers: suppliersEn,
            warehouses: warehousesEn,
            inventory: inventoryEn,
            requisition: requisitionsEn,
            procurement: procurementEn,
            receiving: receivingEn,
            finance: financeEn,
            reports: reportsEn,
            custody: custodyEn,
          },
        },
        translocoConfig: { availableLangs: ['ar', 'en'], defaultLang: lang },
        preloadLangs: true,
      }),
    ),
  ];
}
