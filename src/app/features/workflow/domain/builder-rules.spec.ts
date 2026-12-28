import { builderProblem, moveStep, newStep, toDefinitionInput } from './builder-rules';
import { BuilderStep } from './workflow-admin.model';

const ROLES = [{ name: 'Finance', approvers: ['Mona', 'Karim'] }];

const step = (change: Partial<BuilderStep> = {}): BuilderStep => ({
  ...newStep('k'),
  name: 'Finance',
  role: 'Finance',
  ...change,
});

describe('builder rules', () => {
  it('reports the first thing that stops saving', () => {
    expect(builderProblem([], ROLES)).toBe('noSteps');
    expect(builderProblem([step({ name: ' ' })], ROLES)).toBe('name');
    expect(builderProblem([step({ role: null })], ROLES)).toBe('role');
    expect(builderProblem([step({ requiredApprovals: 3 })], ROLES)).toBe('quorum');
    expect(builderProblem([step({ slaHours: 0 })], ROLES)).toBe('sla');
    expect(builderProblem([step({ minimumAmount: 10 })], ROLES)).toBe('allConditional');
    expect(builderProblem([step(), step({ minimumAmount: 10 })], ROLES)).toBeNull();
  });

  it('numbers the steps by their position', () => {
    const steps = moveStep([step({ name: 'A' }), step({ name: 'B' })], 1, 0);

    const input = toDefinitionInput('PurchaseOrder', ' Orders ', steps);

    expect(input.name).toBe('Orders');
    expect(input.steps.map((item) => [item.order, item.name])).toEqual([
      [1, 'B'],
      [2, 'A'],
    ]);
  });
});
