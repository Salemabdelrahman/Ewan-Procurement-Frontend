import { normalizeText } from '@shared/utils/normalize-text';
import { OrgEmployee, OrgUnit } from './organization.model';

/** Everything the chart needs to draw, count and search, computed once per load. */
export interface OrgTreeIndex {
  readonly units: ReadonlyMap<string, OrgUnit>;
  readonly parentOf: ReadonlyMap<string, string | null>;
  readonly depthOf: ReadonlyMap<string, number>;
  readonly employeesOf: ReadonlyMap<string, readonly OrgEmployee[]>;
  /** Employees whose unit is this one. */
  readonly ownCount: ReadonlyMap<string, number>;
  /** Own count plus every unit below it. */
  readonly totalCount: ReadonlyMap<string, number>;
}

export function indexTree(
  roots: readonly OrgUnit[],
  employees: readonly OrgEmployee[] = [],
): OrgTreeIndex {
  const units = new Map<string, OrgUnit>();
  const parentOf = new Map<string, string | null>();
  const depthOf = new Map<string, number>();
  const employeesOf = new Map<string, OrgEmployee[]>();
  const ownCount = new Map<string, number>();
  const totalCount = new Map<string, number>();

  for (const employee of employees) {
    const list = employeesOf.get(employee.unitId) ?? [];
    list.push(employee);
    employeesOf.set(employee.unitId, list);
  }
  // Manager first, then by name, so the panel opens in a useful order.
  employeesOf.forEach((list) =>
    list.sort((a, b) =>
      a.isManager !== b.isManager ? (a.isManager ? -1 : 1) : a.name.localeCompare(b.name, 'ar'),
    ),
  );

  const walk = (unit: OrgUnit, parent: string | null, depth: number): number => {
    units.set(unit.id, unit);
    parentOf.set(unit.id, parent);
    depthOf.set(unit.id, depth);
    const own = employeesOf.get(unit.id)?.length ?? 0;
    ownCount.set(unit.id, own);
    const total = unit.children.reduce((sum, child) => sum + walk(child, unit.id, depth + 1), own);
    totalCount.set(unit.id, total);
    return total;
  };
  roots.forEach((root) => walk(root, null, 0));

  return { units, parentOf, depthOf, employeesOf, ownCount, totalCount };
}

/** Units open when the chart loads: the first two levels. */
export function initiallyExpanded(index: OrgTreeIndex, depth = 2): Set<string> {
  const open = new Set<string>();
  index.depthOf.forEach((level, id) => {
    if (level < depth) {
      open.add(id);
    }
  });
  return open;
}

export interface TreeSearch {
  /** Units that match, or hold an employee that matches. */
  readonly matched: ReadonlySet<string>;
  /** Ancestors of matches: they stay visible and open so every match can be reached. */
  readonly path: ReadonlySet<string>;
}

export function searchTree(index: OrgTreeIndex, term: string): TreeSearch | null {
  const query = normalizeText(term);
  if (!query) {
    return null;
  }
  const matched = new Set<string>();
  index.units.forEach((unit, id) => {
    const text = [unit.nameAr, unit.nameEn, unit.code, unit.manager?.name ?? ''].join(' ');
    if (normalizeText(text).includes(query) || employeesMatch(index, id, query)) {
      matched.add(id);
    }
  });
  const path = new Set<string>();
  matched.forEach((id) => {
    let parent = index.parentOf.get(id) ?? null;
    while (parent !== null && !path.has(parent)) {
      path.add(parent);
      parent = index.parentOf.get(parent) ?? null;
    }
  });
  return { matched, path };
}

export function filterEmployees(
  employees: readonly OrgEmployee[],
  term: string,
): readonly OrgEmployee[] {
  const query = normalizeText(term);
  return query ? employees.filter((employee) => employeeMatches(employee, query)) : employees;
}

function employeesMatch(index: OrgTreeIndex, unitId: string, query: string): boolean {
  return (index.employeesOf.get(unitId) ?? []).some((employee) => employeeMatches(employee, query));
}

function employeeMatches(employee: OrgEmployee, query: string): boolean {
  return normalizeText(`${employee.name} ${employee.id} ${employee.jobTitle ?? ''}`).includes(
    query,
  );
}
