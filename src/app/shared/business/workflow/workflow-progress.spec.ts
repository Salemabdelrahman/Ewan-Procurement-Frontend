import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { provideTesting } from '../../../../testing/provide-testing';
import { WorkflowGateway } from './workflow-gateway';
import { WorkflowProgressTimeline } from './workflow-progress-timeline/workflow-progress-timeline';
import { WorkflowStepProgress } from './workflow-progress.model';
import { WorkflowRequestActions } from './workflow-request-actions/workflow-request-actions';

const STEPS: WorkflowStepProgress[] = [
  {
    id: '1',
    name: 'Created',
    state: 'approved',
    actor: 'Ali',
    actedAt: '2026-10-25T14:12:00Z',
    parallel: false,
    tasks: [],
  },
  { id: '2', name: 'Clearance', state: 'skipped', parallel: false, tasks: [] },
  {
    id: '3',
    name: 'Committee',
    state: 'pending',
    parallel: true,
    tasks: [
      { id: 'a', assignee: 'Sara', state: 'completed' },
      { id: 'b', assignee: 'Fahd', state: 'pending' },
    ],
  },
  { id: '4', name: 'Finance', state: 'pending', parallel: false, tasks: [] },
];

describe('Workflow progress', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: provideTesting() }));

  it('marks the first waiting step as current and counts parallel tasks', async () => {
    const fixture = TestBed.createComponent(WorkflowProgressTimeline);
    fixture.componentRef.setInput('steps', STEPS);
    await fixture.whenStable();
    const items = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll(
        'li.approved, li.skipped, li.pending',
      ),
    ];
    expect(items.map((item) => item.className.includes('current'))).toEqual([
      false,
      false,
      true,
      false,
    ]);
    expect(items[1].textContent).toContain('Skipped');
    expect(items[2].textContent).toContain('1 / 2');
    expect(items[2].textContent).toContain('1 tasks not done yet');
  });

  describe('row actions', () => {
    let fixture: ComponentFixture<WorkflowRequestActions>;
    const gateway = {
      progress: () => of(STEPS),
      submit: vi.fn(() => of(undefined)),
      cancel: vi.fn(() => of(undefined)),
    };
    const labels = () =>
      [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].map((button) =>
        button.getAttribute('aria-label'),
      );

    beforeEach(async () => {
      TestBed.overrideProvider(WorkflowGateway, { useValue: gateway });
      fixture = TestBed.createComponent(WorkflowRequestActions);
      fixture.componentRef.setInput('request', { id: 'r1', code: 'PR-1' });
      fixture.componentRef.setInput('status', 'approved');
    });

    it.each([
      ['draft', ['Workflow history', 'Submit request', 'Cancel request']],
      ['pending', ['Workflow history', 'Cancel request']],
      ['approved', ['Workflow history']],
    ])('offers the right actions for a %s request', async (status, expected) => {
      fixture.componentRef.setInput('status', status);
      await fixture.whenStable();
      expect(labels()).toEqual(expected);
    });

    it('submits after confirmation and tells the page', async () => {
      await import('@shared/ui/dialog/confirm-dialog/confirm-dialog');
      fixture.componentRef.setInput('status', 'draft');
      const changes: string[] = [];
      fixture.componentInstance.changed.subscribe((change) => changes.push(change));
      await fixture.whenStable();
      (fixture.nativeElement as HTMLElement)
        .querySelector<HTMLButtonElement>('[aria-label="Submit request"]')!
        .click();
      await vi.waitFor(() => expect(document.querySelector('.cdk-dialog-container')).toBeTruthy(), {
        timeout: 4000,
      });
      const confirm = [
        ...document.querySelectorAll<HTMLButtonElement>('.cdk-dialog-container button'),
      ].find((button) => button.textContent?.trim() === 'Submit request')!;
      confirm.click();
      await vi.waitFor(() => expect(changes).toEqual(['submitted']));
      expect(gateway.submit).toHaveBeenCalledWith('r1');
    });
  });
});
