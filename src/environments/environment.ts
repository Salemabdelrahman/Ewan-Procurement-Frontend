import { AppEnvironment } from './environment.model';

/** Production configuration. Replaced at build time for development (see angular.json). */
export const environment: AppEnvironment = {
  production: true,
  apiBaseUrl: '/api/v1',
  securityApiUrl: '/Security',
  releases: ['R1'],
  // Workflow module of the procurement API; keep it under apiBaseUrl so the interceptors apply.
  workflowApiUrl: '/api/v1',
  idleTimeoutMinutes: 30,
};
