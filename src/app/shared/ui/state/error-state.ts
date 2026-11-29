import { Component, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '../button/button';
import { EmptyState } from './empty-state';

/** A read failed: says what happened and offers a retry. */
@Component({
  selector: 'app-error-state',
  imports: [Button, EmptyState, TranslocoPipe],
  template: `
    <app-empty-state
      icon="server-error"
      [heading]="heading() || ('ui.error.title' | transloco)"
      [message]="message() || ('ui.error.message' | transloco)"
    >
      <button appButton type="button" icon="refresh" (click)="retry.emit()">
        {{ 'common.retry' | transloco }}
      </button>
    </app-empty-state>
  `,
  host: { role: 'alert' },
})
export class ErrorState {
  readonly heading = input('');
  readonly message = input('');
  readonly retry = output();
}
