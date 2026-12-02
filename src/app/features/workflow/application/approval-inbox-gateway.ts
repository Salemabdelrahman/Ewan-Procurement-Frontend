import { Observable } from 'rxjs';
import { Assignee, PendingRequest, RequestDetailField } from '../domain/pending-request.model';

/** Port for the requests that wait for the current user. */
export abstract class ApprovalInboxGateway {
  abstract pending(requestCode?: string): Observable<readonly PendingRequest[]>;
  abstract approve(request: PendingRequest, comment: string): Observable<void>;
  abstract reject(request: PendingRequest, comment: string): Observable<void>;
  abstract details(request: PendingRequest): Observable<readonly RequestDetailField[]>;
  /** People of the request's unit who can take the step over. */
  abstract assignees(request: PendingRequest): Observable<readonly Assignee[]>;
  abstract reassign(request: PendingRequest, assigneeId: string): Observable<void>;
}
