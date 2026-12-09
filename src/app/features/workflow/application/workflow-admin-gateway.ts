import { Observable } from 'rxjs';
import {
  DefinitionInput,
  DefinitionStep,
  RequestType,
  SkipCondition,
  StepTemplate,
  UnitOption,
  WorkflowDefinitionSummary,
} from '../domain/workflow-admin.model';

/** Port for setting up workflows. The adapter is chosen in `src/app/composition`. */
export abstract class WorkflowAdminGateway {
  abstract definitions(): Observable<readonly WorkflowDefinitionSummary[]>;
  abstract definitionSteps(definitionId: string): Observable<readonly DefinitionStep[]>;
  abstract stepTemplates(): Observable<readonly StepTemplate[]>;
  abstract skipConditions(): Observable<readonly SkipCondition[]>;
  abstract requestTypes(): Observable<readonly RequestType[]>;
  /** Units of the user's company, flattened in tree order. */
  abstract units(): Observable<readonly UnitOption[]>;
  abstract createDefinition(input: DefinitionInput): Observable<WorkflowDefinitionSummary>;
  /** Requests of this type will follow this workflow from now on. */
  abstract bindRequestType(definitionId: string, requestTypeId: string): Observable<void>;
}
