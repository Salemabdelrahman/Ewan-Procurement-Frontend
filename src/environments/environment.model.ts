/** Delivery releases from the roadmap (R1 internal requests, R2 purchasing, R3 finance). */
export type Release = 'R1' | 'R2' | 'R3';

export interface AppEnvironment {
  readonly production: boolean;
  /** Base URL of the backend API. Consumed through the API_BASE_URL token in core/config. */
  readonly apiBaseUrl: string;
  /** Base URL of the Ewan Security endpoints (/Security/Auth/...). */
  readonly securityApiUrl: string;
  /** Releases visible to users. A rollout switch, not an authorization control. */
  readonly releases: readonly Release[];
  /** Base URL of the workflow service (stages, actions, history). */
  readonly workflowApiUrl: string;
  /** Minutes without activity before the session ends. */
  readonly idleTimeoutMinutes: number;
}