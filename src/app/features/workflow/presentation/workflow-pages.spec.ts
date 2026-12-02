import { TestBed } from '@angular/core/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { SessionStore } from '@core/auth/session-store';
import { WorkflowGateway } from '@shared/business/workflow/workflow-gateway';
import { Observable, of } from 'rxjs';
import { provideTesting } from '../../../../testing/provide-testing';
import { ApprovalInboxGateway } from '../application/approval-inbox-gateway';
import { WorkflowAdminGateway } from '../application/workflow-admin-gateway';
import { PendingRequest } from '../domain/pending-request.model';
import { WORKFLOW_ROUTES } from '../workflow.routes';

const pending = (
  id: string,
  type: string,
  canReassign = false,
  canReject = true,
): PendingRequest => ({
  id,
  requestId: `r${id}`,
  requestCode: `CODE-${id}`,
  requestTypeName: type,
  requesterName: `Requester ${id}`,
  unitId: 'u1',
  unitName: 'IT',
  stepName: 'Direct manager',
  stepStatusName: 'Pending',
  createdAt: '2026-11-18T09:00:00Z',
  dueAt: '2026-11-19T09:00:00Z',
  canReassign,
  canReject,
});

class FakeInbox extends ApprovalInboxGateway {
  items = [
    pending('1', 'Requisition', true),
    pending('2', 'Requisition'),
    pending('3', 'Purchase order', false, false),
  ];
  calls: string[] = [];
  pending(code?: string): Observable<readonly PendingRequest[]> {
    this.calls.push(`pending:${code ?? ''}`);
    return of(code ? this.items.filter((item) => item.requestCode === code) : this.items);
  }
  approve(request: PendingRequest, comment: string): Observable<void> {
    this.calls.push(`approve:${request.id}:${comment}`);
    this.items = this.items.filter((item) => item.id !== request.id);
    return of(undefined);
  }
  reject(request: PendingRequest, comment: string): Observable<void> {
    this.calls.push(`reject:${request.id}:${comment}`);
    return of(undefined);
  }
  details() {
    return of([{ key: 'k', label: 'Warehouse', value: 'Main' }]);
  }
  assignees() {
    return of([{ id: 'e1', name: 'Ziad' }]);
  }
  reassign(request: PendingRequest, assigneeId: string): Observable<void> {
    this.calls.push(`reassign:${request.id}:${assigneeId}`);
    return of(undefined);
  }
}

class FakeAdmin extends WorkflowAdminGateway {
  created: unknown[] = [];
  bound: string[] = [];
  definitions() {
    return of([
      { id: 'd1', code: 'WF-001', name: 'Requisition flow', description: '', isActive: true },
    ]);
  }
  definitionSteps() {
    return of([]);
  }
  stepTemplates() {
    return of([
      { id: 'manager', name: 'Direct manager', executionMode: 'resolved' as const },
      { id: 'finance', name: 'Finance', executionMode: 'resolved' as const },
    ]);
  }
  skipConditions() {
    return of([{ id: '0', name: 'None' }]);
  }
  requestTypes() {
    return of([
      { id: 'r1', name: 'Requisition' },
      { id: 'r2', name: 'Purchase order' },
    ]);
  }
  units() {
    return of([]);
  }
  createDefinition(input: unknown) {
    this.created.push(input);
    return of({ id: 'new', code: 'X', name: 'X', description: '', isActive: true });
  }
  bindRequestType(definitionId: string, typeId: string): Observable<void> {
    this.bound.push(`${definitionId}:${typeId}`);
    return of(undefined);
  }
}

describe('Workflow pages', () => {
  let inbox: FakeInbox;
  let admin: FakeAdmin;
  let harness: RouterTestingHarness;
  const page = () => harness.routeNativeElement!;
  const dialog = () => document.querySelector<HTMLElement>('.cdk-dialog-container');
  const buttons = (root: ParentNode, text: string) =>
    [...root.querySelectorAll<HTMLButtonElement>('button')].filter(
      (b) => b.textContent?.trim() === text,
    );
  const settle = async () => {
    await harness.fixture.whenStable();
    harness.detectChanges();
  };

  beforeAll(
    () =>
      Promise.all([
        import('./inbox-page/inbox-page'),
        import('./definitions-page/definitions-page'),
        import('./definition-builder-page/definition-builder-page'),
        import('@shared/ui/dialog/reason-dialog/reason-dialog'),
      ]),
    60_000,
  );

  beforeEach(() => {
    inbox = new FakeInbox();
    admin = new FakeAdmin();
    TestBed.configureTestingModule({
      providers: [
        ...provideTesting('en', [{ path: 'approvals', children: WORKFLOW_ROUTES }]),
        { provide: ApprovalInboxGateway, useValue: inbox },
        { provide: WorkflowAdminGateway, useValue: admin },
        { provide: WorkflowGateway, useValue: { progress: () => of([]) } },
      ],
    });
    TestBed.inject(SessionStore).start(
      {
        accessToken: 't',
        refreshToken: null,
        user: {
          id: '1',
          userName: 'u',
          nameAr: 'a',
          nameEn: 'a',
          permissions: ['admin.workflows'],
        },
      },
      false,
    );
  });

  describe('pending requests', () => {
    beforeEach(async () => {
      harness = await RouterTestingHarness.create('/approvals');
      await settle();
    });

    it('groups the requests by type and opens the first group', () => {
      const groups = page().querySelectorAll('app-workflow-task-group');
      expect(
        [...groups].map((group) => group.querySelector('.label')?.textContent?.trim()),
      ).toEqual(['Requisition', 'Purchase order']);
      expect(groups[0].querySelector('.panel')?.hasAttribute('hidden')).toBe(false);
      expect(groups[1].querySelector('.panel')?.hasAttribute('hidden')).toBe(true);
      expect(page().querySelectorAll('app-workflow-task-card')).toHaveLength(3);
    });

    it('keeps a single group open, like the HR accordion', () => {
      const groups = page().querySelectorAll('app-workflow-task-group');
      const toggle = (index: number) =>
        groups[index].querySelector<HTMLButtonElement>('button[aria-expanded]')!;
      const open = () => [...groups].map((_, index) => toggle(index).getAttribute('aria-expanded'));
      toggle(1).click();
      harness.detectChanges();
      expect(open()).toEqual(['false', 'true']);
      toggle(1).click();
      harness.detectChanges();
      expect(open()).toEqual(['false', 'false']);
    });

    it('hides reject on steps that may only be approved', () => {
      expect(buttons(page(), 'Approve')).toHaveLength(3);
      expect(buttons(page(), 'Reject')).toHaveLength(2);
    });

    it('offers reassign only to managers', () => {
      expect(buttons(page(), 'Reassign')).toHaveLength(1);
    });

    it('approves with an optional comment and reloads the list', async () => {
      buttons(page(), 'Approve')[0].click();
      await vi.waitFor(() => expect(dialog()?.querySelector('form')).toBeTruthy(), {
        timeout: 4000,
      });
      dialog()!
        .querySelector('form')!
        .dispatchEvent(new Event('submit', { cancelable: true }));
      await vi.waitFor(() => expect(inbox.calls).toContain('approve:1:'));
      await settle();
      expect(page().querySelectorAll('app-workflow-task-card')).toHaveLength(2);
    });

    it('asks for a reason before rejecting', async () => {
      buttons(page(), 'Reject')[0].click();
      await vi.waitFor(() => expect(dialog()?.querySelector('textarea')).toBeTruthy(), {
        timeout: 4000,
      });
      const form = dialog()!.querySelector('form')!;
      form.dispatchEvent(new Event('submit', { cancelable: true }));
      await new Promise((resolve) => setTimeout(resolve));
      expect(inbox.calls.some((call) => call.startsWith('reject'))).toBe(false);

      const area = dialog()!.querySelector('textarea')!;
      area.value = 'Wrong price';
      area.dispatchEvent(new Event('input'));
      form.dispatchEvent(new Event('submit', { cancelable: true }));
      await vi.waitFor(() => expect(inbox.calls).toContain('reject:1:Wrong price'));
    });

    it('opens on one request number from the link', async () => {
      await harness.navigateByUrl('/approvals?requestCode=CODE-3');
      await settle();
      expect(inbox.calls.at(-1)).toBe('pending:CODE-3');
      expect(page().querySelectorAll('app-workflow-task-card')).toHaveLength(1);
    });
  });

  it('assigns a request type to a workflow from the searchable list', async () => {
    harness = await RouterTestingHarness.create('/approvals/definitions');
    await settle();
    buttons(page(), 'Assign request type')[0].click();
    await settle();
    const popover = document.querySelector<HTMLElement>('.popover')!;
    const search = popover.querySelector('input')!;
    search.value = 'purchase';
    search.dispatchEvent(new Event('input'));
    await settle();
    const options = [...popover.querySelectorAll<HTMLButtonElement>('li button')];
    expect(options.map((option) => option.textContent?.trim())).toEqual(['Purchase order']);
    options[0].click();
    await vi.waitFor(() => expect(admin.bound).toEqual(['d1:r2']));
  });

  it('builds a workflow and refuses the same step twice in a row', async () => {
    harness = await RouterTestingHarness.create('/approvals/definitions/new');
    await settle();
    const add = (name: string) =>
      page().querySelector<HTMLButtonElement>(`button[aria-label="Add ${name}"]`)!;
    add('Direct manager').click();
    await settle();
    expect(add('Direct manager').disabled).toBe(true);
    add('Finance').click();
    await settle();
    expect(page().querySelectorAll('.step')).toHaveLength(2);

    const save = buttons(page(), 'Save workflow')[0];
    expect(save.disabled).toBe(true);
    const [code, name] = page().querySelectorAll<HTMLInputElement>('.header-form input');
    code.value = 'WF-9';
    code.dispatchEvent(new Event('input'));
    name.value = 'New flow';
    name.dispatchEvent(new Event('input'));
    await settle();
    expect(save.disabled).toBe(false);
    save.click();
    await vi.waitFor(() => expect(admin.created).toHaveLength(1));
    expect(admin.created[0]).toMatchObject({
      code: 'WF-9',
      name: 'New flow',
      steps: [
        { templateId: 'manager', order: 1, slaHours: 24 },
        { templateId: 'finance', order: 2, slaHours: 24 },
      ],
    });
  });
});
