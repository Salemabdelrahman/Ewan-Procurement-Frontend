import { OrgEmployee, OrgUnit } from './organization.model';
import { filterEmployees, indexTree, initiallyExpanded, searchTree } from './org-tree';

const unit = (id: string, nameAr: string, children: OrgUnit[] = []): OrgUnit => ({
  id,
  companyId: 'c',
  parentId: null,
  nameAr,
  nameEn: '',
  code: id,
  accountCode: '',
  type: { id: 't', name: 'Department' },
  manager: null,
  isActive: true,
  children,
});
const employee = (id: string, name: string, unitId: string, isManager = false): OrgEmployee => ({
  id,
  name,
  unitId,
  isManager,
});

const ROOTS = [
  unit('a', 'الإدارة العامة', [unit('a1', 'تقنية المعلومات', [unit('a11', 'الدعم الفني')])]),
  unit('b', 'إدارة السكنات'),
];
const PEOPLE = [
  employee('1', 'زياد', 'a1'),
  employee('2', 'أحمد', 'a1', true),
  employee('3', 'سارة', 'a11'),
  employee('4', 'منى', 'b'),
];

describe('organization tree', () => {
  const index = indexTree(ROOTS, PEOPLE);

  it('counts the employees of a unit and of everything below it', () => {
    expect([index.ownCount.get('a'), index.totalCount.get('a')]).toEqual([0, 3]);
    expect([index.ownCount.get('a1'), index.totalCount.get('a1')]).toEqual([2, 3]);
  });

  it('lists the manager first', () => {
    expect(index.employeesOf.get('a1')?.map((person) => person.name)).toEqual(['أحمد', 'زياد']);
  });

  it('opens the first two levels', () => {
    expect([...initiallyExpanded(index)].sort()).toEqual(['a', 'a1', 'b']);
  });

  it('finds units by name and by their employees, and keeps their ancestors on the path', () => {
    const byName = searchTree(index, 'الدعم')!;
    expect([...byName.matched]).toEqual(['a11']);
    expect([...byName.path].sort()).toEqual(['a', 'a1']);
    expect([...searchTree(index, 'ساره')!.matched]).toEqual(['a11']);
    expect(searchTree(index, '  ')).toBeNull();
  });

  it('filters the employees of a unit', () => {
    expect(filterEmployees(PEOPLE, 'منى').map((person) => person.id)).toEqual(['4']);
  });
});
