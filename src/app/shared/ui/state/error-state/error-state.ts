import { Component, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '../../button/button';
import { EmptyState } from '../empty-state/empty-state';

/** A read failed: says what happened and offers a retry. */
@Component({
  selector: 'app-error-state',
  imports: [Button, EmptyState, TranslocoPipe],
  templateUrl: './error-state.html',
  host: { role: 'alert' },
})
export class ErrorState {
  readonly heading = input('');
  readonly message = input('');
  readonly retry = output();
}
