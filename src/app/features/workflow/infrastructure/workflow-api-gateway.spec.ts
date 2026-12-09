import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { WORKFLOW_API_URL } from '@core/config/workflow-api-url.token';
import { HANDLE_ERROR_LOCALLY, IDEMPOTENCY_KEY } from '@core/http/http-context';
import { firstValueFrom } from 'rxjs';
import { provideTesting } from '../../../../testing/provide-testing';
import { WorkflowApiGateway } from './workflow-api-gateway';
import { WorkflowTaskDto } from './workflow.dto';

const BASE = 'https://api.test/v1/workflow';
const TASK: WorkflowTaskDto = {
  id: 't1',
  instanceId: 'i1',
  documentId: 'doc-1',
  definitionId: 'def',
  stepId: 'manager',
  stepNameAr: 'اعتماد المدير',
  stepNameEn: 'Manager approval',
};

describe('WorkflowApiGateway', () => {
  let gateway: WorkflowApiGateway;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ...provideTesting('ar'),
        provideHttpClient(),
        provideHttpClientTesting(),
        WorkflowApiGateway,
        { provide: WORKFLOW_API_URL, useValue: 'https://api.test/v1/' },
      ],
    });
    gateway = TestBed.inject(WorkflowApiGateway);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('has no definition endpoint yet', async () => {
    await expect(firstValueFrom(gateway.definition('Requisition'))).rejects.toMatchObject({
      kind: 'unavailable',
    });
  });

  it('turns the user task of a document into its stage with the three decisions', async () => {
    const result = firstValueFrom(gateway.currentStage('doc-1'));
    backend.expectOne(`${BASE}/tasks/my`).flush({ items: [TASK] });
    const stage = await result;
    expect(stage).toMatchObject({ id: 'manager', definitionId: 'def', nameAr: 'اعتماد المدير' });
    expect(stage.actions.map((action) => [action.id, action.commentRequired])).toEqual([
      ['approve', false],
      ['return', true],
      ['reject', true],
    ]);
  });

  it('offers only the decisions the task allows, and none without a task', async () => {
    const limited = firstValueFrom(gateway.currentStage('doc-1'));
    backend.expectOne(`${BASE}/tasks/my`).flush([{ ...TASK, allowedDecisions: ['approve'] }]);
    expect((await limited).actions.map((action) => action.id)).toEqual(['approve']);

    const none = firstValueFrom(gateway.currentStage('doc-9'));
    backend.expectOne(`${BASE}/tasks/my`).flush([TASK]);
    expect((await none).actions).toEqual([]);
  });

  it('reads the history of the instance behind the document', async () => {
    const result = firstValueFrom(gateway.history('doc-1'));
    backend.expectOne(`${BASE}/tasks/my`).flush([TASK]);
    backend.expectOne(`${BASE}/instances/i1/history`).flush([
      {
        id: 'h1',
        action: 'return',
        stepNameAr: 'المدير',
        actorName: 'سارة',
        onBehalfOfName: 'خالد',
        comment: 'المواصفات',
        occurredAtUtc: '2026-11-20T08:00:00Z',
      },
    ]);
    expect(await result).toEqual([
      {
        id: 'h1',
        kind: 'return',
        actionLabel: undefined,
        stage: 'المدير',
        actor: 'سارة',
        onBehalfOf: 'خالد',
        comment: 'المواصفات',
        occurredAt: '2026-11-20T08:00:00Z',
      },
    ]);
  });

  it('decides each task once and reports the refused ones without stopping', async () => {
    const result = firstValueFrom(
      gateway.decide({
        entities: [
          { id: 'doc-1', code: 'PR-1' },
          { id: 'doc-2', code: 'PR-2' },
          { id: 'doc-3', code: 'PR-3' },
        ],
        stageId: 'manager',
        actionId: 'reject',
        comment: 'السعر',
        requestId: 'req',
      }),
    );
    backend.expectOne(`${BASE}/tasks/my`).flush([TASK, { ...TASK, id: 't2', documentId: 'doc-2' }]);

    const first = backend.expectOne(`${BASE}/tasks/t1/reject`);
    expect(first.request.body).toEqual({ comment: 'السعر' });
    expect(first.request.context.get(IDEMPOTENCY_KEY)).toBe('req:doc-1');
    expect(first.request.context.get(HANDLE_ERROR_LOCALLY)).toBe(true);
    first.flush(null);
    backend
      .expectOne(`${BASE}/tasks/t2/reject`)
      .flush({ errorCode: 'INVALID_DOCUMENT_STATE' }, { status: 409, statusText: 'x' });

    expect(await result).toEqual([
      { entityId: 'doc-1', code: 'PR-1', changed: true },
      { entityId: 'doc-2', code: 'PR-2', changed: false },
      { entityId: 'doc-3', code: 'PR-3', changed: false },
    ]);
  });

  it('refuses an action that is not a task decision', async () => {
    const command = {
      entities: [{ id: 'doc-1', code: 'PR-1' }],
      stageId: 's',
      actionId: 'confirm-budget',
      comment: '',
      requestId: 'r',
    };
    await expect(firstValueFrom(gateway.decide(command))).rejects.toMatchObject({
      code: 'INVALID_TRANSITION',
    });
  });
});
