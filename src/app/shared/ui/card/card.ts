import { booleanAttribute, Component, input } from '@angular/core';

/** White panel of the ERP ("portlet"), with an optional title and header actions. */
@Component({
  selector: 'app-card',
  templateUrl: './card.html',
  styleUrl: './card.scss',
})
export class Card {
  readonly heading = input('');
  /** No padding, for tables that reach the edges. */
  readonly flush = input(false, { transform: booleanAttribute });
}
