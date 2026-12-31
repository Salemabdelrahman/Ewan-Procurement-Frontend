import { DIALOG_DATA } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { Icon } from '@shared/ui/icon/icon';
import { SearchInput } from '@shared/ui/search-input/search-input';
import { EmptyState } from '@shared/ui/state/empty-state/empty-state';
import { OrgEmployee } from '../../domain/organization.model';
import { filterEmployees } from '../../domain/org-tree';

export interface EmployeesDrawerData {
  readonly unitName: string;
  readonly employees: readonly OrgEmployee[];
}

/** Employees of one unit, manager first, with a search box. */
@Component({
  selector: 'app-employees-drawer',
  imports: [DialogShell, EmptyState, Icon, SearchInput, TranslocoPipe],
  templateUrl: './employees-drawer.html',
  styleUrl: './employees-drawer.scss',
})
export class EmployeesDrawer {
  protected readonly data = inject<EmployeesDrawerData>(DIALOG_DATA);
  protected readonly query = signal('');
  protected readonly people = computed(() => filterEmployees(this.data.employees, this.query()));
}
