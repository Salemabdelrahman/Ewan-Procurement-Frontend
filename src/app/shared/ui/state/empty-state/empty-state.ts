import { Component, input } from '@angular/core';
import { Icon } from '../../icon/icon';
import { IconName } from '../../icon/icon-registry';

/** Nothing to show. Project a button to offer the next step. */
@Component({
  selector: 'app-empty-state',
  imports: [Icon],
  templateUrl: './empty-state.html',
  styleUrl: './empty-state.scss',
})
export class EmptyState {
  readonly icon = input<IconName>('empty');
  readonly heading = input.required<string>();
  readonly message = input('');
}
