import { Observable } from 'rxjs';
import {
  LocationInput,
  Manager,
  NewWarehouseInput,
  Warehouse,
  WarehouseDetailsInput,
} from '../domain/warehouse.model';

export abstract class WarehouseGateway {
  abstract canManage(): Observable<boolean>;
  abstract warehouses(search: string): Observable<readonly Warehouse[]>;
  abstract warehouse(id: string): Observable<Warehouse>;
  abstract managers(): Observable<readonly Manager[]>;
  abstract create(input: NewWarehouseInput): Observable<string>;
  abstract update(id: string, input: WarehouseDetailsInput): Observable<void>;
  abstract setStatus(id: string, isActive: boolean): Observable<void>;
  abstract addLocation(warehouseId: string, input: LocationInput): Observable<void>;
  abstract renameLocation(warehouseId: string, locationId: string, name: string): Observable<void>;
  abstract setLocationStatus(
    warehouseId: string,
    locationId: string,
    isActive: boolean,
  ): Observable<void>;
}
