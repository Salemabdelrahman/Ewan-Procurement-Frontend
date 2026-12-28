import { Observable } from 'rxjs';
import {
  ApproverRole,
  Definition,
  DefinitionInput,
  DefinitionSummary,
} from '../domain/workflow-admin.model';

export abstract class WorkflowAdminGateway {
  abstract canManage(): Observable<boolean>;
  abstract definitions(): Observable<readonly DefinitionSummary[]>;
  abstract definition(id: string): Observable<Definition>;
  abstract documentTypes(): Observable<readonly string[]>;
  abstract roles(): Observable<readonly ApproverRole[]>;
  abstract save(input: DefinitionInput): Observable<void>;
}
