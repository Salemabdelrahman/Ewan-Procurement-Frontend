/** Someone who can manage a company or a unit. */
export interface PersonRef {
  readonly id: string;
  readonly name: string;
}

export interface Company {
  readonly id: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly isActive: boolean;
  readonly generalManager: PersonRef | null;
  readonly executiveManager: PersonRef | null;
}

export interface UnitType {
  readonly id: string;
  readonly name: string;
}

/** A department, section or other unit. Units form a tree inside one company. */
export interface OrgUnit {
  readonly id: string;
  readonly companyId: string;
  readonly parentId: string | null;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly code: string;
  /** Code in the chart of accounts. Cannot change after creation. */
  readonly accountCode: string;
  readonly type: UnitType;
  readonly manager: PersonRef | null;
  readonly isActive: boolean;
  readonly children: readonly OrgUnit[];
}

export interface CompanyUnits {
  readonly company: Company;
  readonly units: readonly OrgUnit[];
}

export interface OrgEmployee {
  readonly id: string;
  readonly name: string;
  readonly jobTitle?: string;
  readonly unitId: string;
  readonly isManager: boolean;
}

export interface OrgChart {
  readonly company: Company;
  readonly units: readonly OrgUnit[];
  readonly employees: readonly OrgEmployee[];
}

/** An employee of another company who can be given access to a company. */
export interface AccessEmployee {
  readonly id: string;
  readonly name: string;
  readonly number: string;
  readonly companyName: string;
}

/** Who, besides its own employees, may switch to a company. */
export interface CompanyAccess {
  readonly companyId: string;
  /** Employees of the other companies; the company's own employees are not listed. */
  readonly employees: readonly AccessEmployee[];
  readonly employeeIds: readonly string[];
}

export interface CompanyInput {
  readonly id?: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly generalManagerId: string | null;
  readonly executiveManagerId: string | null;
  readonly isActive: boolean;
}

export interface UnitInput {
  readonly id?: string;
  readonly companyId: string;
  readonly parentId: string | null;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly code: string;
  readonly accountCode: string;
  readonly typeId: string;
  readonly managerId: string | null;
  readonly isActive: boolean;
}

export function localName(item: { nameAr: string; nameEn: string }, language: string): string {
  return language === 'en' ? item.nameEn || item.nameAr : item.nameAr || item.nameEn;
}
