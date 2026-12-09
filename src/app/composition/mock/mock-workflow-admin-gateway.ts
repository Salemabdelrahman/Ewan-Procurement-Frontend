import { Injectable } from '@angular/core';
import { WorkflowAdminGateway } from '@features/workflow/application/workflow-admin-gateway';
import {
  DefinitionInput,
  DefinitionStep,
  RequestType,
  SkipCondition,
  StepTemplate,
  UnitOption,
  WorkflowDefinitionSummary,
} from '@features/workflow/domain/workflow-admin.model';
import { delay, Observable, of } from 'rxjs';

const TEMPLATES: StepTemplate[] = [
  { id: 'manager', name: 'المدير المباشر', executionMode: 'resolved' },
  { id: 'hr', name: 'الموارد البشرية', executionMode: 'resolved' },
  { id: 'finance', name: 'الإدارة المالية', executionMode: 'resolved' },
  { id: 'payroll', name: 'الرواتب', executionMode: 'resolved' },
  { id: 'warehouse', name: 'مدير المستودع', executionMode: 'resolved' },
  { id: 'committee', name: 'لجنة المشتريات', executionMode: 'resolved' },
  { id: 'requester', name: 'الموظف مقدم الطلب', executionMode: 'resolved' },
  { id: 'departments', name: 'إدارات محددة (إخلاء طرف)', executionMode: 'units' },
];
const SKIP: SkipCondition[] = [
  { id: '0', name: 'لا يوجد' },
  { id: '1', name: 'إذا كان مقدم الطلب مديرًا' },
  { id: '2', name: 'إذا كانت القيمة أقل من 1,000 ر.س' },
];
const TYPES: RequestType[] = [
  { id: 'r1', name: 'طلب احتياج' },
  { id: 'r2', name: 'أمر شراء' },
  { id: 'r3', name: 'استلام بضاعة' },
  { id: 'r4', name: 'فاتورة مورد' },
  { id: 'r5', name: 'طلب سلفة' },
  { id: 'r6', name: 'تسوية عهدة' },
];
const UNITS: UnitOption[] = [
  { id: 'u1', name: 'الإدارة العامة', depth: 0 },
  { id: 'u3', name: 'تقنية المعلومات', depth: 1 },
  { id: 'u5', name: 'المشتريات', depth: 1 },
  { id: 'u6', name: 'الشؤون القانونية', depth: 1 },
  { id: 'u7', name: 'إدارة السكنات', depth: 0 },
  { id: 'u8', name: 'سكنات الأعمال', depth: 1 },
];

/** Development only. Created workflows are kept in memory until the page is reloaded. */
@Injectable()
export class MockWorkflowAdminGateway extends WorkflowAdminGateway {
  private definitions$: WorkflowDefinitionSummary[] = [
    def('d1', 'WF-001', 'دورة طلب الاحتياج', 'Requisition workflow'),
    def('d2', 'WF-002', 'دورة أمر الشراء', 'Purchase order workflow'),
    def('d3', 'WF-003', 'دورة استلام البضاعة', 'Goods receipt workflow'),
    def('d4', 'WF-004', 'دورة فاتورة المورد', 'Supplier invoice workflow'),
    def('d5', 'WF-005', 'السلف', 'Loan Workflow'),
    def('d6', 'WF-006', 'تسوية العهد', '', false),
  ];
  private readonly steps = new Map<string, DefinitionStep[]>([
    [
      'd1',
      [
        step(1, 'المدير المباشر', 24),
        step(2, 'مدير المستودع', 24, 'إذا كانت القيمة أقل من 1,000 ر.س'),
        step(3, 'إدارات محددة (إخلاء طرف)', 48, null, ['تقنية المعلومات', 'الشؤون القانونية']),
      ],
    ],
    [
      'd5',
      [
        step(1, 'الموارد البشرية', 24),
        step(2, 'الإدارة المالية', 24),
        step(3, 'الرواتب - اعتماد السلفة', 24),
      ],
    ],
  ]);

  override definitions(): Observable<readonly WorkflowDefinitionSummary[]> {
    return this.reply([...this.definitions$]);
  }

  override definitionSteps(definitionId: string): Observable<readonly DefinitionStep[]> {
    return this.reply(this.steps.get(definitionId) ?? []);
  }

  override stepTemplates(): Observable<readonly StepTemplate[]> {
    return this.reply(TEMPLATES);
  }

  override skipConditions(): Observable<readonly SkipCondition[]> {
    return this.reply(SKIP);
  }

  override requestTypes(): Observable<readonly RequestType[]> {
    return this.reply(TYPES);
  }

  override units(): Observable<readonly UnitOption[]> {
    return this.reply(UNITS);
  }

  override createDefinition(input: DefinitionInput): Observable<WorkflowDefinitionSummary> {
    const created = def(`d${Date.now()}`, input.code, input.name, input.description);
    this.definitions$ = [...this.definitions$, created];
    this.steps.set(
      created.id,
      input.steps.map((item) =>
        step(
          item.order,
          TEMPLATES.find((template) => template.id === item.templateId)?.name ?? item.templateId,
          item.slaHours,
          item.skipConditionId === '0'
            ? null
            : (SKIP.find((skip) => skip.id === item.skipConditionId)?.name ?? null),
          item.targetUnitIds.map((id) => UNITS.find((unit) => unit.id === id)?.name ?? id),
          item.mandatory,
        ),
      ),
    );
    return this.reply(created);
  }

  override bindRequestType(): Observable<void> {
    return this.reply(undefined);
  }

  private reply<T>(value: T): Observable<T> {
    return of(value).pipe(delay(350));
  }
}

function def(
  id: string,
  code: string,
  name: string,
  description: string,
  isActive = true,
): WorkflowDefinitionSummary {
  return { id, code, name, description, isActive };
}

function step(
  order: number,
  name: string,
  slaHours: number,
  skipCondition: string | null = null,
  targetUnits: string[] = [],
  mandatory = true,
): DefinitionStep {
  return { order, name, slaHours, mandatory, skipCondition, targetUnits };
}
