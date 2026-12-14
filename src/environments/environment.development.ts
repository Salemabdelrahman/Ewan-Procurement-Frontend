import { AppEnvironment } from './environment.model';

export const environment: AppEnvironment = {
  production: false,
  apiBaseUrl: '/api/v1',
  securityApiUrl: '/Security',
  releases: ['R1', 'R2', 'R3'],
  workflowApiUrl: '/api/v1',
  idleTimeoutMinutes: 30,
  mockAuth: false,
};
