/** A request that waits for the current user, as the pending requests screen shows it. */
export interface PendingRequest {
  /** Id of the task (or request step) the user acts on. */
  readonly id: string;
  /** Id of the request itself: details and history are read with it. */
  readonly requestId: string;
  readonly requestCode: string;
  readonly requestTypeName: string;
  readonly requesterName: string;
  readonly unitId: string | null;
  readonly unitName: string | null;
  readonly stepName: string;
  readonly stepStatusName: string;
  /** ISO dates. */
  readonly createdAt: string;
  readonly dueAt: string | null;
  /** Managers may hand the step to someone else in their unit. */
  readonly canReassign: boolean;
  /** Some steps may only be approved; the reject button is hidden for them. */
  readonly canReject: boolean;
}

export interface PendingRequestGroup {
  readonly name: string;
  readonly items: readonly PendingRequest[];
}

export type DetailValue =
  string | number | boolean | null | readonly Readonly<Record<string, string>>[];

/** One field of the request details dialog. A list of rows is shown as a table. */
export interface RequestDetailField {
  readonly key: string;
  readonly label: string;
  readonly value: DetailValue;
}

export interface Assignee {
  readonly id: string;
  readonly name: string;
}

/** Groups by request type, keeping the order in which the types first appear. */
export function groupByType(requests: readonly PendingRequest[]): PendingRequestGroup[] {
  const groups = new Map<string, PendingRequest[]>();
  for (const request of requests) {
    const list = groups.get(request.requestTypeName) ?? [];
    list.push(request);
    groups.set(request.requestTypeName, list);
  }
  return [...groups].map(([name, items]) => ({ name, items }));
}
