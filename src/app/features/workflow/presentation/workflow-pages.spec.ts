import { TestBed } from '@angular/core/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { SessionStore } from '@core/auth/session-store';
import { Observable, of } from 'rxjs';
import { provideTesting } from '../../../../testing/provide-testing';
import { ApprovalInboxGateway } from '../application/approval-inbox-gateway';
import { WorkflowAdminGateway } from '../application/workflow-admin-gateway';
import { PendingRequest, RequestDecision } from '../domain/pending-request.model';
import { DefinitionInput } from '../domain/workflow-admin.model';
import { WORKFLOW_ROUTES } from '../workflow.routes';

const pending = (id: string, documentType: string, canReassign = false): PendingRequest => ({
  id,
  documentId: `d${id}`,
  documentType,
  documentVersion: 1,
  number: `CODE-${id}`,
  requesterName: `Requester ${id}`,
  amount: 100,
  stepName: 'Direct manager',
  createdAt: '2026-11-18T09:00:00Z',
  dueAt: '2026-11-19T09:00:00Z',
  onBehalfOfName: canReassign ? null : 'Sara',
  canReassign,
});

class FakeInbox extends ApprovalInboxGateway {
  items = [pending('1', 'PurchaseRequisition', true), pending('2', 'PurchaseOrder')];
  calls: string[] = [];
  pending(): Observable<readonly PendingRequest[]> {
    return of(this.items);
  }
  decide(request: PendingRequest, decision: RequestDecision): Observable<void> {
    this.calls.push(`${decision}:${request.id}`);
    return of(undefined);
  }
  details() {
    return of({
      purpose: 'Paper',
      warehouseName: 'Main',
      supplierName: null,
      currencyCode: null,
      amount: 100,
      lines: [],
      steps: [],
      history: [],
    });
  }
  assignees() {
    return of([]);
  }
  reassign() {
    return of(undefined);
  }
  delegations() {
    return of([]);
  }
  people() {
    return of([]);
  }
  delegate() {
    return of(undefined);
  }
  revokeDelegation() {
    return of(undefined);
  }
}

class FakeAdmin extends WorkflowAdminGateway {
  manage = true;
  saved: DefinitionInput[] = [];
  canManage() {
    return of(this.manage);
  }
  definitions() {
    return of([
      {
        id: 'w1',
        documentType: 'PurchaseRequisition',
        name: 'Requisitions',
        versionCount: 2,
        effectiveVersion: 2,
      },
    ]);
  }
  definition() {
    return of({
      id: 'w1',
      documentType: 'PurchaseRequisition',
      name: 'Requisitions',
      steps: [
        {
          order: 1,
          name: 'Manager',
          role: 'Manager',
          requiredApprovals: 1,
          slaHours: 24,
          minimumAmount: null,
        },
      ],
    });
  }
  documentTypes() {
    return of(['PurchaseRequisition', 'PurchaseOrder']);
  }
  roles() {
    return of([{ name: 'Manager', approvers: ['Ali'] }]);
  }
  save(input: DefinitionInput): Observable<void> {
    this.saved.push(input);
    return of(undefined);
  }
}

describe('workflow pages', () => {
  beforeAll(
    () =>
      Promise.all([
        import('./inbox-page/inbox-page'),
        import('./definitions-page/definitions-page'),
        import('./definition-builder-page/definition-builder-page'),
      ]),
    30_000,
  );

  let inbox: FakeInbox;
  let admin: FakeAdmin;

  beforeEach(() => {
    inbox = new FakeInbox();
    admin = new FakeAdmin();
    TestBed.configureTestingModule({
      providers: [
        provideTesting('en', [...WORKFLOW_ROUTES]),
        { provide: ApprovalInboxGateway, useValue: inbox },
        { provide: WorkflowAdminGateway, useValue: admin },
      ],
    });
    TestBed.inject(SessionStore);
  });

  const open = async (url: string) => {
    const harness = await RouterTestingHarness.create(url);
    await harness.fixture.whenStable();
    harness.detectChanges();
    return harness;
  };

  const text = (harness: RouterTestingHarness) => harness.routeNativeElement?.textContent ?? '';

  it('groups the waiting requests by document type', async () => {
    const harness = await open('/');

    expect(text(harness)).toContain('Purchase requisition');
    expect(text(harness)).toContain('Purchase order');
    expect(text(harness)).toContain('CODE-1');
  });

  it('filters by the request number', async () => {
    const harness = await open('/?requestCode=code-2');

    expect(text(harness)).toContain('CODE-2');
    expect(text(harness)).not.toContain('CODE-1');
  });

  it('offers to create only the missing workflow', async () => {
    const harness = await open('/definitions');

    expect(text(harness)).toContain('Create workflow: Purchase order');
    expect(text(harness)).not.toContain('Create workflow: Purchase requisition');
    expect(text(harness)).toContain('New version');
  });

  it('hides the editing actions from users who cannot manage', async () => {
    admin.manage = false;

    const harness = await open('/definitions');

    expect(text(harness)).not.toContain('New version');
    expect(text(harness)).not.toContain('Create workflow');
  });

  it('starts a new version from the current steps and publishes it', async () => {
    const harness = await open('/definitions/new?type=PurchaseRequisition');
    const save = [...(harness.routeNativeElement?.querySelectorAll('button') ?? [])].find(
      (button) => button.textContent?.includes('Save and publish'),
    );

    save?.click();
    await harness.fixture.whenStable();

    expect(admin.saved).toHaveLength(1);
    expect(admin.saved[0].name).toBe('Requisitions');
    expect(admin.saved[0].steps[0].role).toBe('Manager');
  });
});
