export interface TaskDto {
  readonly taskId: string;
  readonly instanceId: string;
  readonly documentType: string;
  readonly documentId: string;
  readonly documentVersion: number;
  readonly documentNumber: string | null;
  readonly requesterName: string;
  readonly amount: number | null;
  readonly stepName: string;
  readonly delegatedForName: string | null;
  readonly startedAtUtc: string;
  readonly dueAtUtc: string;
  readonly canReassign: boolean;
}

export interface ProgressTaskDto {
  readonly id: string;
  readonly assigneeName: string;
  readonly status: number;
  readonly actedAtUtc: string | null;
}

export interface ProgressStepDto {
  readonly order: number;
  readonly name: string;
  readonly requiredApprovals: number;
  readonly tasks: readonly ProgressTaskDto[];
}

export interface ProgressEntryDto {
  readonly id: string;
  readonly taskId: string | null;
  readonly action: number | null;
  readonly actorName: string;
  readonly onBehalfOfName: string | null;
  readonly targetName: string | null;
  readonly stepName: string | null;
  readonly comment: string | null;
  readonly occurredAtUtc: string;
}

export interface ProgressDto {
  readonly instanceId: string;
  readonly documentVersion: number;
  readonly status: number;
  readonly steps: readonly ProgressStepDto[];
  readonly history: readonly ProgressEntryDto[];
}

export interface DocumentLineDto {
  readonly productCode: string;
  readonly productNameAr: string;
  readonly productNameEn: string;
  readonly unitNameAr: string;
  readonly unitNameEn: string;
  readonly quantity: number;
  readonly unitPrice: number | null;
}

export interface TaskDetailsDto {
  readonly task: TaskDto;
  readonly document: {
    readonly purpose: string | null;
    readonly warehouseName: string | null;
    readonly supplierName: string | null;
    readonly currencyCode: string | null;
    readonly amount: number | null;
    readonly lines: readonly DocumentLineDto[];
  };
  readonly progress: ProgressDto;
}

export interface PersonDto {
  readonly id: string;
  readonly name: string;
  readonly userName: string;
}

export interface DelegationDto {
  readonly id: string;
  readonly delegatorName: string;
  readonly delegateName: string;
  readonly effectiveFromUtc: string;
  readonly effectiveToUtc: string;
  readonly mine: boolean;
}

export interface RoleDto {
  readonly name: string;
  readonly approvers: readonly PersonDto[];
}

export interface DefinitionSummaryDto {
  readonly id: string;
  readonly documentType: string;
  readonly name: string;
  readonly versionCount: number;
  readonly effectiveVersionNumber: number | null;
}

export interface DefinitionDto {
  readonly id: string;
  readonly documentType: string;
  readonly name: string;
  readonly versions: readonly {
    readonly versionNumber: number;
    readonly status: number;
    readonly effectiveToUtc: string | null;
    readonly steps: readonly {
      readonly order: number;
      readonly name: string;
      readonly approverRole: string;
      readonly requiredApprovals: number;
      readonly slaHours: number;
      readonly conditions: readonly { readonly type: number; readonly value: string }[];
    }[];
  }[];
}
