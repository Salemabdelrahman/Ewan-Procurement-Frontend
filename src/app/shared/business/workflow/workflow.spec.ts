import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PermissionChecker } from '@shared/utils/permission-checker';
import { Observable, of, throwError } from 'rxjs';
import { provideTesting } from '../../../../testing/provide-testing';
import { DocumentWorkflow } from './document-workflow/document-workflow';
import { WorkflowGateway } from './workflow-gateway';
import { WorkflowPanel } from './workflow-panel/workflow-panel';
import {
  toStageFilter,
  WorkflowDecisionCommand,
  WorkflowDecisionOutcome,
  WorkflowDefinition,
  WorkflowEntityRef,
  WorkflowStage,
  WorkflowStageFilter,
} from './workflow.model';

const stage = (id: string, statusId: string | null, actions: WorkflowStage['actions'] = []) => ({
  id,
  nameAr: `مرحلة ${id}`,
  nameEn: `Stage ${id}`,
  definitionId: 'def',
  statusId,
  workflowStatusId: statusId && `wf-${statusId}`,
  actions,
});
const APPROVE = {
  id: 'approve',
  stageId: 'manager',
  nameAr: 'اعتماد',
  nameEn: 'Approve',
  kind: 'approve' as const,
  permission: 'can.approve',
  commentRequired: false,
};
const HIDDEN = { ...APPROVE, id: 'hidden', nameEn: 'Secret', permission: 'not.granted' };
const DEFINITION: WorkflowDefinition = {
  key: 'Requisition',
  layout: 'flat',
  statusField: 'StatusId',
  groups: [
    {
      id: 'g',
      nameAr: '',
      nameEn: '',
      stages: [stage('all', null), stage('manager', 'Pending', [APPROVE, HIDDEN])],
    },
  ],
};

class FakeGateway extends WorkflowGateway {
  decided: WorkflowDecisionCommand[] = [];
  outcomes: WorkflowDecisionOutcome[] = [];
  definition(): Observable<WorkflowDefinition> {
    return of(DEFINITION);
  }
  currentStage(): Observable<WorkflowStage> {
    return of(DEFINITION.groups[0].stages[1]);
  }
  history() {
    return of([
      {
        id: '1',
        actionLabel: 'اعتماد',
        stage: 'Manager',
        actor: 'Sara',
        occurredAt: '2026-11-20T08:00:00Z',
      },
    ]);
  }
  progress() {
    return of([]);
  }
  submit(): Observable<void> {
    return of(undefined);
  }
  cancel(): Observable<void> {
    return of(undefined);
  }
  decide(command: WorkflowDecisionCommand): Observable<readonly WorkflowDecisionOutcome[]> {
    this.decided.push(command);
    return of(this.outcomes);
  }
}

@Component({
  imports: [WorkflowPanel],
  template: `
    <app-workflow-panel
      definitionKey="Requisition"
      [selection]="selection()"
      (stageChange)="filters.push($event)"
      (completed)="completed.push($event)"
    />
  `,
})
class ListHost {
  readonly selection = signal<readonly WorkflowEntityRef[]>([]);
  readonly filters: WorkflowStageFilter[] = [];
  readonly completed: (readonly WorkflowDecisionOutcome[])[] = [];
}

describe('Workflow components', () => {
  let gateway: FakeGateway;
  const dialog = () => document.querySelector<HTMLElement>('.cdk-dialog-container');

  beforeAll(
    () =>
      Promise.all([
        import('@shared/ui/dialog/reason-dialog/reason-dialog'),
        import('./workflow-history-dialog/workflow-history-dialog'),
      ]),
    60_000,
  );

  beforeEach(() => {
    gateway = new FakeGateway();
    TestBed.configureTestingModule({
      providers: [
        ...provideTesting(),
        { provide: WorkflowGateway, useValue: gateway },
        { provide: PermissionChecker, useValue: { has: (p: string) => p === 'can.approve' } },
      ],
    });
  });

  it('turns a stage into list criteria; "all" has none', () => {
    const [all, manager] = DEFINITION.groups[0].stages;
    expect(toStageFilter(DEFINITION, all).criteria).toEqual([]);
    expect(toStageFilter(DEFINITION, manager).criteria).toEqual([
      { field: 'StatusId', value: 'Pending' },
      { field: 'WorkFlowStatusId', value: 'wf-Pending' },
    ]);
  });

  describe('panel', () => {
    let fixture: ComponentFixture<ListHost>;
    const element = () => fixture.nativeElement as HTMLElement;
    const buttons = () => [...element().querySelectorAll<HTMLButtonElement>('button')];
    const button = (text: string) => buttons().find((b) => b.textContent?.trim() === text)!;

    beforeEach(async () => {
      fixture = TestBed.createComponent(ListHost);
      await fixture.whenStable();
    });

    it('selects the first stage and tells the page', () => {
      expect(fixture.componentInstance.filters.at(-1)?.stage.id).toBe('all');
      expect(element().querySelector('[aria-selected=true]')?.textContent?.trim()).toBe(
        'Stage all',
      );
    });

    it('emits the new filter and shows only allowed actions of the stage', async () => {
      button('Stage manager').click();
      await fixture.whenStable();
      expect(fixture.componentInstance.filters.at(-1)?.criteria).toHaveLength(2);
      expect(button('Approve')).toBeTruthy();
      expect(button('Secret')).toBeUndefined();
      expect(button('Approve').disabled).toBe(true);
      expect(element().textContent).toContain('Select one or more documents');
    });

    it('applies the action to the selection and reports each document', async () => {
      gateway.outcomes = [
        { entityId: '1', code: 'PR-1', changed: true },
        { entityId: '2', code: 'PR-2', changed: false },
      ];
      button('Stage manager').click();
      fixture.componentInstance.selection.set([
        { id: '1', code: 'PR-1' },
        { id: '2', code: 'PR-2' },
      ]);
      await fixture.whenStable();
      button('Approve').click();

      await vi.waitFor(() => expect(dialog()?.querySelector('textarea')).toBeTruthy(), {
        timeout: 4000,
      });
      expect(dialog()!.textContent).toContain('2 document(s)');
      dialog()!
        .querySelector('form')!
        .dispatchEvent(new Event('submit', { cancelable: true }));

      await vi.waitFor(() => expect(fixture.componentInstance.completed).toHaveLength(1));
      await fixture.whenStable();
      expect(gateway.decided[0]).toMatchObject({
        stageId: 'manager',
        actionId: 'approve',
        comment: '',
        entities: [
          { id: '1', code: 'PR-1' },
          { id: '2', code: 'PR-2' },
        ],
      });
      expect(gateway.decided[0].requestId).toMatch(/^[0-9a-f-]{36}$/);
      expect(element().textContent).toContain('The status of these documents changed');
      expect(element().textContent).toContain('did not change');
    });

    it('offers the history only for one selected document', async () => {
      expect(button('Comments and history')).toBeUndefined();
      fixture.componentInstance.selection.set([{ id: '1', code: 'PR-1' }]);
      await fixture.whenStable();
      button('Comments and history').click();
      await vi.waitFor(() => expect(dialog()?.textContent).toContain('History of PR-1'), {
        timeout: 4000,
      });
      await vi.waitFor(() => expect(dialog()?.textContent).toContain('Sara'));
    });

    it('offers a retry when the workflow cannot be loaded', async () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          ...provideTesting(),
          {
            provide: WorkflowGateway,
            useValue: Object.assign(new FakeGateway(), {
              definition: () => throwError(() => new Error('x')),
            }),
          },
        ],
      });
      fixture = TestBed.createComponent(ListHost);
      await fixture.whenStable();
      expect(element().textContent).toContain('could not be loaded');
      expect(button('Try again')).toBeTruthy();
    });
  });

  it('shows the current stage of a document and reports its decision', async () => {
    gateway.outcomes = [{ entityId: '1', code: 'PR-1', changed: true }];
    const fixture = TestBed.createComponent(DocumentWorkflow);
    fixture.componentRef.setInput('entity', { id: '1', code: 'PR-1' });
    const decided: WorkflowDecisionOutcome[] = [];
    fixture.componentInstance.decided.subscribe((outcome) => decided.push(outcome));
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Stage manager');
    [...element.querySelectorAll('button')]
      .find((b) => b.textContent?.includes('Approve'))!
      .click();
    await vi.waitFor(() => expect(dialog()?.querySelector('form')).toBeTruthy(), { timeout: 4000 });
    dialog()!
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { cancelable: true }));
    await vi.waitFor(() =>
      expect(decided).toEqual([{ entityId: '1', code: 'PR-1', changed: true }]),
    );
  });
});
