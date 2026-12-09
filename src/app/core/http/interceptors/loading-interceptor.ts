import { inject } from '@angular/core';
import { finalize } from 'rxjs';
import { SKIP_LOADING } from '../http-context';
import { LoadingService } from '../loading-service';
import { forApi } from './api-scope';

export const loadingInterceptor = forApi((request, next) => {
  if (request.context.get(SKIP_LOADING)) {
    return next(request);
  }
  const loading = inject(LoadingService);
  loading.start();
  return next(request).pipe(finalize(() => loading.stop()));
});
