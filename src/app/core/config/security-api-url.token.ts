import { InjectionToken } from '@angular/core';
import { environment } from '@env/environment';

export const SECURITY_API_URL = new InjectionToken<string>('SECURITY_API_URL', {
    providedIn: 'root',
    factory: () => environment.securityApiUrl,
});