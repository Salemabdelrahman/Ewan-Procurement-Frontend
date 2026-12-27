import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_BASE_URL } from '@core/config/api-base-url.token';
import { HANDLE_ERROR_LOCALLY } from '@core/http/http-context';
import { map, Observable } from 'rxjs';
import { WarehouseGateway } from '../application/warehouse-gateway';
import {
  LocationInput,
  Manager,
  NewWarehouseInput,
  ProductTypeId,
  Warehouse,
  WarehouseDetailsInput,
} from '../domain/warehouse.model';
import { WarehouseDto } from './warehouse.dto';

@Injectable()
export class WarehouseApiGateway extends WarehouseGateway {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL).replace(/\/+$/, '')}/warehouses`;
  private readonly local = { context: new HttpContext().set(HANDLE_ERROR_LOCALLY, true) };

  override canManage(): Observable<boolean> {
    return this.http
      .get<{ readonly canManage: boolean }>(`${this.url}/access`, this.local)
      .pipe(map((access) => access.canManage));
  }

  override warehouses(search: string): Observable<readonly Warehouse[]> {
    const params = search ? new HttpParams().set('query', search) : new HttpParams();
    return this.http
      .get<WarehouseDto[]>(this.url, { params })
      .pipe(map((items) => items.map(toWarehouse)));
  }

  override warehouse(id: string): Observable<Warehouse> {
    return this.http.get<WarehouseDto>(`${this.url}/${id}`).pipe(map(toWarehouse));
  }

  override managers(): Observable<readonly Manager[]> {
    return this.http.get<Manager[]>(`${this.url}/managers`);
  }

  override create(input: NewWarehouseInput): Observable<string> {
    const body = {
      code: input.code,
      name: input.name,
      managerUserId: input.managerId,
      productTypes: input.productTypes,
      locations: input.locations,
    };
    return this.http
      .post<{ readonly id: string }>(this.url, body, this.local)
      .pipe(map((created) => created.id));
  }

  override update(id: string, input: WarehouseDetailsInput): Observable<void> {
    const body = {
      name: input.name,
      managerUserId: input.managerId,
      productTypes: input.productTypes,
    };
    return this.http.put<void>(`${this.url}/${id}`, body, this.local);
  }

  override setStatus(id: string, isActive: boolean): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}/status`, { isActive }, this.local);
  }

  override addLocation(warehouseId: string, input: LocationInput): Observable<void> {
    return this.http.post<void>(`${this.url}/${warehouseId}/locations`, input, this.local);
  }

  override renameLocation(warehouseId: string, locationId: string, name: string): Observable<void> {
    const url = `${this.url}/${warehouseId}/locations/${locationId}`;
    return this.http.put<void>(url, { name }, this.local);
  }

  override setLocationStatus(
    warehouseId: string,
    locationId: string,
    isActive: boolean,
  ): Observable<void> {
    const url = `${this.url}/${warehouseId}/locations/${locationId}/status`;
    return this.http.put<void>(url, { isActive }, this.local);
  }
}

function toWarehouse(dto: WarehouseDto): Warehouse {
  return {
    id: dto.id,
    branchId: dto.branchId,
    code: dto.code,
    name: dto.name,
    isActive: dto.isActive,
    managerId: dto.managerUserId,
    managerName: dto.managerName,
    productTypes: dto.allowedProductTypes as readonly ProductTypeId[],
    stockedProducts: dto.stockedProductCount,
    locations: dto.locations.map((location) => ({
      id: location.id,
      code: location.code,
      name: location.name,
      isActive: location.isActive,
      stockedProducts: location.stockedProductCount,
    })),
  };
}
