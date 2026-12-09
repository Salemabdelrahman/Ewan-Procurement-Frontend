import {
  builderProblem,
  canAppend,
  moveStep,
  newStep,
  removeStep,
  toDefinitionInput,
} from './builder-rules';
import { StepTemplate } from './workflow-admin.model';

const MANAGER: StepTemplate = { id: 'm', name: 'المدير المباشر', executionMode: 'resolved' };
const HR: StepTemplate = { id: 'h', name: 'الموارد البشرية', executionMode: 'resolved' };
const UNITS: StepTemplate = { id: 'u', name: 'إدارات محددة', executionMode: 'units' };
const FINANCE: StepTemplate = { id: 'f', name: 'المالية', executionMode: 'resolved' };

describe('workflow builder rules', () => {
  const steps = [newStep(MANAGER, '1'), newStep(HR, '2'), newStep(MANAGER, '3')];

  it('refuses the same step twice in a row', () => {
    expect(canAppend(steps, MANAGER)).toBe(false);
    expect(canAppend(steps, HR)).toBe(true);
  });

  it('refuses a move or a removal that puts equal steps together', () => {
    expect(moveStep(steps, 2, 1)).toBeNull();
    const three = [newStep(MANAGER, 'a'), newStep(HR, 'b'), newStep(FINANCE, 'c')];
    expect(moveStep(three, 2, 0)?.map((step) => step.key)).toEqual(['c', 'a', 'b']);
    expect(removeStep(steps, 1)).toBeNull();
    expect(removeStep(steps, 2)?.map((step) => step.key)).toEqual(['1', '2']);
  });

  it('explains what blocks saving', () => {
    expect(builderProblem([])).toBe('noSteps');
    expect(builderProblem([{ ...newStep(HR, 'x'), slaHours: 0 }])).toBe('sla');
    expect(builderProblem([newStep(UNITS, 'x')])).toBe('units');
    expect(builderProblem([{ ...newStep(UNITS, 'x'), targetUnitIds: ['d1'] }])).toBeNull();
  });

  it('numbers the steps and keeps units only where they are used', () => {
    const input = toDefinitionInput({ code: ' WF-1 ', name: 'سلف', description: '' }, [
      { ...newStep(HR, 'a'), targetUnitIds: ['ignored'] },
      { ...newStep(UNITS, 'b'), targetUnitIds: ['d1'], slaHours: 48 },
    ]);
    expect(input.code).toBe('WF-1');
    expect(input.steps).toEqual([
      {
        templateId: 'h',
        order: 1,
        slaHours: 24,
        mandatory: true,
        skipConditionId: '0',
        targetUnitIds: [],
      },
      {
        templateId: 'u',
        order: 2,
        slaHours: 48,
        mandatory: true,
        skipConditionId: '0',
        targetUnitIds: ['d1'],
      },
    ]);
  });
});
