export type Release = 'R1' | 'R2' | 'R3';

export interface AppEnvironment {
  readonly production: boolean;
  readonly apiBaseUrl: string;
  readonly securityApiUrl: string;
  readonly releases: readonly Release[];
  readonly workflowApiUrl: string;
  readonly idleTimeoutMinutes: number;
  readonly mockAuth?: boolean;
}
