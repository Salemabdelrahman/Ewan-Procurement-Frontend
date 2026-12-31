export interface DefinitionSummary {
  readonly id: string;
  readonly documentType: string;
  readonly name: string;
  readonly versionCount: number;
  readonly effectiveVersion: number | null;
}

export interface DefinitionStep {
  readonly order: number;
  readonly name: string;
  readonly role: string;
  readonly requiredApprovals: number;
  readonly slaHours: number;
  readonly minimumAmount: number | null;
}

export interface Definition {
  readonly id: string;
  readonly documentType: string;
  readonly name: string;
  readonly steps: readonly DefinitionStep[];
}

export interface ApproverRole {
  readonly name: string;
  readonly approvers: readonly string[];
}

export interface BuilderStep {
  readonly key: string;
  readonly name: string;
  readonly role: string | null;
  readonly requiredApprovals: number | null;
  readonly slaHours: number | null;
  readonly minimumAmount: number | null;
}

export interface DefinitionInput {
  readonly documentType: string;
  readonly name: string;
  readonly steps: readonly DefinitionStep[];
}
