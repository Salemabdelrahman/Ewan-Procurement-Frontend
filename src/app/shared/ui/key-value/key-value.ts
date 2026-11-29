import { Component, input } from '@angular/core';

/** One row of a details page. Put several inside `<app-key-value-list>`. */
@Component({
  selector: 'app-key-value',
  template: `
    <dt>{{ label() }}</dt>
    <dd><ng-content>—</ng-content></dd>
  `,
  styles: `
    :host {
      display: grid;
      align-content: start;
      gap: 0.125rem;
      min-width: 0;
    }

    dt {
      color: var(--color-text-muted);
      font-size: var(--text-xs);
    }

    dd {
      color: var(--color-text-strong);
      font-weight: 600;
      overflow-wrap: anywhere;
    }
  `,
})
export class KeyValue {
  readonly label = input.required<string>();
}

@Component({
  selector: 'app-key-value-list',
  template: `<dl><ng-content /></dl>`,
  styles: `
    dl {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(12rem, 100%), 1fr));
      gap: var(--space-4) var(--space-5);
    }
  `,
})
export class KeyValueList {}
