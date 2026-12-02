import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_BASE_URL } from '@core/config/api-base-url.token';
import { HANDLE_ERROR_LOCALLY } from '@core/http/http-context';
import { Observable } from 'rxjs';
import { OrganizationGateway } from '../application/organization-gateway';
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

/**
 * Adapter for the Organization module of the procurement API (roadmap Phase 2:
 * companies, branches, departments, cost centers).
 * TODO: the roadmap does not list these endpoints or payloads. The routes below follow the
 * `/api/v1/<module>/<resource>` convention and the bodies are the client models as they are;
 * confirm both with the backend before relying on them.
 */
@Injectable()
export class OrganizationApiGateway extends OrganizationGateway {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL).replace(/\/+$/, '')}/organization`;
  /** Saving dialogs show the error themselves. */
  private readonly local = { context: new HttpContext().set(HANDLE_ERROR_LOCALLY, true) };

  override companies(): Observable<readonly Company[]> {
    return this.http.get<Company[]>(`${this.url}/companies`);
  }

  override saveCompany(input: CompanyInput): Observable<Company> {
    return input.id
      ? this.http.put<Company>(`${this.url}/companies/${input.id}`, input, this.local)
      : this.http.post<Company>(`${this.url}/companies`, input, this.local);
  }

  override people(): Observable<readonly PersonRef[]> {
    return this.http.get<PersonRef[]>(`${this.url}/managers`);
  }

  override units(companyId: string): Observable<CompanyUnits> {
    return this.http.get<CompanyUnits>(`${this.url}/companies/${companyId}/units`);
  }

  override saveUnit(input: UnitInput): Observable<OrgUnit> {
    return input.id
      ? this.http.put<OrgUnit>(`${this.url}/units/${input.id}`, input, this.local)
      : this.http.post<OrgUnit>(`${this.url}/units`, input, this.local);
  }

  override unitTypes(): Observable<readonly UnitType[]> {
    return this.http.get<UnitType[]>(`${this.url}/unit-types`);
  }

  override chart(companyId: string): Observable<OrgChart> {
    return this.http.get<OrgChart>(`${this.url}/companies/${companyId}/chart`);
  }

  // TODO: HR uses `CompanyAccess/GetCompanyAccess?companyId=` and
  // `CompanyAccess/SaveCompanyAccess { companyId, employeeIds }`; confirm the procurement routes.
  override companyAccess(companyId: string): Observable<CompanyAccess> {
    return this.http.get<CompanyAccess>(`${this.url}/companies/${companyId}/access`);
  }

  override saveCompanyAccess(companyId: string, employeeIds: readonly string[]): Observable<void> {
    return this.http.put<void>(
      `${this.url}/companies/${companyId}/access`,
      { companyId, employeeIds },
      this.local,
    );
  }
}
