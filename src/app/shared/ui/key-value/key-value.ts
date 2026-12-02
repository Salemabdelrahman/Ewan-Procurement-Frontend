import { Component, input } from '@angular/core';

/** One row of a details page. Put several inside `<app-key-value-list>`. */
@Component({
  selector: 'app-key-value',
  templateUrl: './key-value.html',
  styleUrl: './key-value.scss',
})
export class KeyValue {
  readonly label = input.required<string>();
}
