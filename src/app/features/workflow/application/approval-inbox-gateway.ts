import { Observable } from 'rxjs';
import {
  Delegation,
  DelegationInput,
  PendingRequest,
  Person,
  RequestDecision,
  RequestDetails,
} from '../domain/pending-request.model';

export abstract class ApprovalInboxGateway {
  abstract pending(): Observable<readonly PendingRequest[]>;
  abstract decide(
    request: PendingRequest,
    decision: RequestDecision,
    comment: string,
  ): Observable<void>;
  abstract details(request: PendingRequest): Observable<RequestDetails>;
  abstract assignees(request: PendingRequest): Observable<readonly Person[]>;
  abstract reassign(request: PendingRequest, assigneeId: string, reason: string): Observable<void>;
  abstract delegations(): Observable<readonly Delegation[]>;
  abstract people(): Observable<readonly Person[]>;
  abstract delegate(input: DelegationInput): Observable<void>;
  abstract revokeDelegation(id: string): Observable<void>;
}
