import { InjectionToken } from '@angular/core';
import { environment } from '@env/environment';

/**
 * Base URL of the workflow endpoints (`<url>/workflow/...`). It is the procurement API itself,
 * so the API interceptors (token, language, errors) apply to it.
 */
export const WORKFLOW_API_URL = new InjectionToken<string>('WORKFLOW_API_URL', {
  providedIn: 'root',
  factory: () => environment.workflowApiUrl,
});
