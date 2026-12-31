import { Observable } from 'rxjs';
import {
  Company,
  CompanyAccess,
  CompanyInput,
  CompanyUnits,
  OrgChart,
  OrgUnit,
  PersonRef,
  UnitInput,
  UnitType,
} from '../domain/organization.model';

/** Port to the organization service. The adapter is chosen in `src/app/composition`. */
export abstract class OrganizationGateway {
  abstract companies(): Observable<readonly Company[]>;
  abstract saveCompany(input: CompanyInput): Observable<Company>;
  /** People who can be chosen as managers. */
  abstract people(): Observable<readonly PersonRef[]>;
  abstract units(companyId: string): Observable<CompanyUnits>;
  abstract saveUnit(input: UnitInput): Observable<OrgUnit>;
  abstract unitTypes(): Observable<readonly UnitType[]>;
  abstract chart(companyId: string): Observable<OrgChart>;
  abstract companyAccess(companyId: string): Observable<CompanyAccess>;
  /** Replaces the list of employees from other companies who may switch to this company. */
  abstract saveCompanyAccess(companyId: string, employeeIds: readonly string[]): Observable<void>;
}
