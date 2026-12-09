import { Injectable } from '@angular/core';
import { OrganizationGateway } from '@features/organization/application/organization-gateway';
import {
  AccessEmployee,
  Company,
  CompanyAccess,
  CompanyInput,
  CompanyUnits,
  OrgChart,
  OrgEmployee,
  OrgUnit,
  PersonRef,
  UnitInput,
  UnitType,
} from '@features/organization/domain/organization.model';
import { AppError } from '@core/errors/app-error';
import { delay, mergeMap, Observable, of, throwError } from 'rxjs';

const PEOPLE: PersonRef[] = [
  { id: 'p1', name: 'أحمد عبدالنبي أحمد سليمان' },
  { id: 'p2', name: 'محمد حسين صالح غنيم' },
  { id: 'p3', name: 'سارة محمد العتيبي' },
  { id: 'p4', name: 'خالد عمر الشهري' },
  { id: 'p5', name: 'منى سالم القحطاني' },
];
const TYPES: UnitType[] = [
  { id: 't1', name: 'GeneralManagement' },
  { id: 't2', name: 'Department' },
  { id: 't3', name: 'SubDepartment' },
  { id: 't4', name: 'Section' },
];

type FlatUnit = Omit<OrgUnit, 'children'>;
/** Employees of every company, by company id, for the "users with access" list. */
const STAFF: readonly (AccessEmployee & { readonly companyId: string })[] = [
  ['333', 'أحمد عبدالنبي أحمد سليمان', '1'],
  ['1021', 'زياد فهد', '1'],
  ['2040', 'عبدالرحمن سالم', '2'],
  ['2041', 'هند يوسف', '2'],
  ['2055', 'ماجد الدوسري', '2'],
  ['4010', 'محمد حسين صالح غنيم', '4'],
  ['4012', 'ريم الحربي', '4'],
  ['4013', 'سلطان المطيري', '4'],
  ['5001', 'فيصل الزهراني', '5'],
  ['5002', 'تركي الغامدي', '5'],
].map(([number, name, companyId]) => ({
  id: `s${number}`,
  number,
  name,
  companyId,
  companyName: '',
}));

/** Development only. Changes are kept in memory until the page is reloaded. */
@Injectable()
export class MockOrganizationGateway extends OrganizationGateway {
  private companies$: Company[] = [
    company('1', 'ايوان للاستقدام', 'Ewan Recruitment', 'p1', 'p1'),
    company('2', 'ايوان اللوجستية', 'Ewan Logistics', 'p1', 'p1'),
    company('4', 'ايوان للتجارة', 'Ewan Trading', 'p2', 'p1'),
    company('5', 'ايوان للحراسات', 'Ewan Security', 'p1', 'p1', false),
  ];
  private units$: FlatUnit[] = [
    unit('u1', '1', null, 'الإدارة العامة', 'General Management', '1001', 't1', 'p1'),
    unit('u2', '1', 'u1', 'العقود والعروض', 'Contracts', '1002', 't2', 'p2'),
    unit('u3', '1', 'u1', 'تقنية المعلومات', 'IT', '1003', 't2', 'p2'),
    unit('u4', '1', 'u3', 'الدعم الفني', 'Technical Support', '1031', 't4', 'p4'),
    unit('u5', '1', 'u1', 'المشتريات', 'Purchasing', '1004', 't2', 'p3'),
    unit('u6', '1', 'u1', 'الشؤون القانونية', 'Legal', '1005', 't2', null),
    unit('u7', '1', null, 'إدارة السكنات', 'Accommodation Department', '10001', 't2', 'p2'),
    unit('u8', '1', 'u7', 'سكنات الأعمال', 'Business Housing', '10002', 't3', 'p2'),
    unit('u9', '1', 'u7', 'سكنات الأفراد', 'Individuals Housing', '10003', 't3', 'p2'),
    unit('u10', '1', 'u7', 'سكنات الساعة (ماي ميد)', 'Hourly Housing', '10004', 't3', 'p5', false),
  ];
  private readonly employees: OrgEmployee[] = [
    ['e1', 'أحمد عبدالنبي أحمد سليمان', 'u1', true, 'المدير العام'],
    ['e2', 'محمد حسين صالح غنيم', 'u3', true, 'مدير تقنية المعلومات'],
    ['e3', 'زياد فهد', 'u3', false, 'مطور برمجيات'],
    ['e4', 'ريم خالد', 'u3', false, 'محللة أنظمة'],
    ['e5', 'خالد عمر الشهري', 'u4', true, 'مشرف الدعم'],
    ['e6', 'عبدالله سعيد', 'u4', false, 'فني دعم'],
    ['e7', 'سارة محمد العتيبي', 'u5', true, 'مديرة المشتريات'],
    ['e8', 'فهد العتيبي', 'u5', false, 'مشتري'],
    ['e9', 'نورة علي', 'u2', false, 'أخصائية عقود'],
    ['e10', 'عاملة ماي ميد 7', 'u10', false, 'عاملة منزلية'],
    ['e11', 'عاملة ماي ميد 8', 'u10', false, 'عاملة منزلية'],
    ['e12', 'منى سالم القحطاني', 'u8', true, 'مشرفة سكن'],
  ].map(([id, name, unitId, isManager, jobTitle]) => ({
    id: String(id),
    name: String(name),
    unitId: String(unitId),
    isManager: Boolean(isManager),
    jobTitle: String(jobTitle),
  }));

  private readonly access = new Map<string, readonly string[]>([['1', ['s2040', 's4010']]]);

  override companyAccess(companyId: string): Observable<CompanyAccess> {
    const employees = STAFF.filter((item) => item.companyId !== companyId).map(
      ({ companyId: owner, ...employee }) => ({
        ...employee,
        companyName: this.companies$.find((item) => item.id === owner)?.nameAr ?? '',
      }),
    );
    return this.reply({ companyId, employees, employeeIds: this.access.get(companyId) ?? [] });
  }

  override saveCompanyAccess(companyId: string, employeeIds: readonly string[]): Observable<void> {
    this.access.set(companyId, [...employeeIds]);
    return this.reply(undefined);
  }

  override companies(): Observable<readonly Company[]> {
    return this.reply([...this.companies$]);
  }

  override saveCompany(input: CompanyInput): Observable<Company> {
    const saved = company(
      input.id ?? String(Date.now()),
      input.nameAr,
      input.nameEn,
      input.generalManagerId,
      input.executiveManagerId,
      input.isActive,
    );
    this.companies$ = input.id
      ? this.companies$.map((item) => (item.id === input.id ? saved : item))
      : [...this.companies$, saved];
    return this.reply(saved);
  }

  override people(): Observable<readonly PersonRef[]> {
    return this.reply(PEOPLE);
  }

  override units(companyId: string): Observable<CompanyUnits> {
    return this.reply({ company: this.company(companyId), units: this.tree(companyId) });
  }

  override saveUnit(input: UnitInput): Observable<OrgUnit> {
    const duplicate = this.units$.some(
      (item) =>
        item.companyId === input.companyId &&
        item.code &&
        item.code === input.code &&
        item.id !== input.id,
    );
    if (duplicate) {
      return of(null).pipe(
        delay(400),
        mergeMap(() =>
          throwError(() => new AppError({ kind: 'business', code: 'CODE_DUPLICATE' })),
        ),
      );
    }
    const saved = unit(
      input.id ?? `u${Date.now()}`,
      input.companyId,
      input.parentId,
      input.nameAr,
      input.nameEn,
      input.code,
      input.typeId,
      input.managerId,
      input.isActive,
      input.accountCode,
    );
    this.units$ = input.id
      ? this.units$.map((item) =>
          item.id === input.id ? { ...saved, accountCode: item.accountCode } : item,
        )
      : [...this.units$, saved];
    return this.reply({ ...saved, children: [] });
  }

  override unitTypes(): Observable<readonly UnitType[]> {
    return this.reply(TYPES);
  }

  override chart(companyId: string): Observable<OrgChart> {
    const tree = this.tree(companyId);
    const ids = new Set(
      this.units$.filter((item) => item.companyId === companyId).map((item) => item.id),
    );
    return this.reply({
      company: this.company(companyId),
      units: tree,
      employees: this.employees.filter((employee) => ids.has(employee.unitId)),
    });
  }

  private company(id: string): Company {
    return this.companies$.find((item) => item.id === id) ?? this.companies$[0];
  }

  private tree(companyId: string, parentId: string | null = null): OrgUnit[] {
    return this.units$
      .filter((item) => item.companyId === companyId && item.parentId === parentId)
      .map((item) => ({ ...item, children: this.tree(companyId, item.id) }));
  }

  private reply<T>(value: T): Observable<T> {
    return of(value).pipe(delay(350));
  }
}

function person(id: string | null): PersonRef | null {
  return PEOPLE.find((item) => item.id === id) ?? null;
}

function company(
  id: string,
  nameAr: string,
  nameEn: string,
  generalManagerId: string | null,
  executiveManagerId: string | null,
  isActive = true,
): Company {
  return {
    id,
    nameAr,
    nameEn,
    isActive,
    generalManager: person(generalManagerId),
    executiveManager: person(executiveManagerId),
  };
}

function unit(
  id: string,
  companyId: string,
  parentId: string | null,
  nameAr: string,
  nameEn: string,
  code: string,
  typeId: string,
  managerId: string | null,
  isActive = true,
  accountCode = `4${code}`,
): FlatUnit {
  return {
    id,
    companyId,
    parentId,
    nameAr,
    nameEn,
    code,
    accountCode,
    type: TYPES.find((type) => type.id === typeId) ?? TYPES[1],
    manager: person(managerId),
    isActive,
  };
}
