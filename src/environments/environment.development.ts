import { AppEnvironment } from './environment.model';

export const environment: AppEnvironment = {
  production: false,
  // TODO: replace with the procurement backend URL once it is available.
  apiBaseUrl: 'http://localhost:5000/api/v1',
  releases: ['R1', 'R2', 'R3'],
  // Not called in development: the in-memory workflow gateway is used.
  workflowApiUrl: 'http://localhost:5000/api/v1',
  idleTimeoutMinutes: 30,
};
