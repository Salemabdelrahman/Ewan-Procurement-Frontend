import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { provideTesting } from '../../../../testing/provide-testing';
import { ApprovalInboxApiGateway } from './approval-inbox-api-gateway';
import { WorkflowAdminApiGateway } from './workflow-admin-api-gateway';
import { toSteps } from './workflow.mapper';

const TASK = {
  taskId: 't1',
  instanceId: 'i1',
  documentType: 'PurchaseRequisition',
  documentId: 'd1',
  documentVersion: 3,
  documentNumber: 'PR-1',
  requesterName: 'Ali',
  amount: 500,
  stepName: 'Manager',
  delegatedForName: null,
  startedAtUtc: '2026-12-01T09:00:00',
  dueAtUtc: '2026-12-02T09:00:00',
  canReassign: true,
};

describe('workflow adapters', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTesting(),
        ApprovalInboxApiGateway,
        WorkflowAdminApiGateway,
      ],
    });
  });

  const http = () => TestBed.inject(HttpTestingController);

  it('decides with the document version the task was read with', async () => {
    const gateway = TestBed.inject(ApprovalInboxApiGateway);
    const pending = firstValueFrom(gateway.pending());
    http().expectOne('/api/v1/workflow/tasks/my').flush([TASK]);
    const [request] = await pending;

    expect(request.number).toBe('PR-1');
    expect(request.createdAt).toBe('2026-12-01T09:00:00Z');

    gateway.decide(request, 'return', 'fix it').subscribe();
    const call = http().expectOne('/api/v1/workflow/tasks/t1/return');
    expect(call.request.body).toEqual({ documentVersion: 3, comment: 'fix it' });
  });

  it('saves a workflow as published with its amount condition', () => {
    TestBed.inject(WorkflowAdminApiGateway)
      .save({
        documentType: 'PurchaseOrder',
        name: 'Orders',
        steps: [
          {
            order: 1,
            name: 'Finance',
            role: 'Finance',
            requiredApprovals: 2,
            slaHours: 24,
            minimumAmount: 1000,
          },
        ],
      })
      .subscribe();

    const call = http().expectOne('/api/v1/workflow/definitions');
    expect(call.request.body.publish).toBe(true);
    expect(call.request.body.steps[0]).toMatchObject({
      approverRole: 'Finance',
      conditions: [{ type: 1, value: '1000' }],
    });
  });

  it('shows a step as approved once its quorum is reached', () => {
    const steps = toSteps(
      {
        instanceId: 'i1',
        documentVersion: 1,
        status: 1,
        history: [],
        steps: [
          {
            order: 1,
            name: 'Committee',
            requiredApprovals: 1,
            tasks: [
              { id: 'a', assigneeName: 'Mona', status: 3, actedAtUtc: '2026-12-01T10:00:00' },
              { id: 'b', assigneeName: 'Karim', status: 6, actedAtUtc: null },
            ],
          },
          {
            order: 2,
            name: 'Director',
            requiredApprovals: 1,
            tasks: [{ id: 'c', assigneeName: 'Sara', status: 2, actedAtUtc: null }],
          },
        ],
      },
      'en',
    );

    expect(steps.map((item) => item.state)).toEqual(['approved', 'pending']);
    expect(steps[0].actor).toBe('Mona');
  });
});
