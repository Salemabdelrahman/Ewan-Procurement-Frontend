import { Component, input, model } from '@angular/core';
import { Icon } from '@shared/ui/icon/icon';
import { uniqueId } from '@shared/utils/uuid';

/** Collapsible group of pending tasks of one request type, with the number of tasks. */
@Component({
  selector: 'app-workflow-task-group',
  imports: [Icon],
  template: `
    <h2 class="heading">
      <button
        class="toggle"
        type="button"
        [attr.aria-expanded]="expanded()"
        [attr.aria-controls]="panelId"
        (click)="expanded.set(!expanded())"
      >
        <app-icon
          class="chevron"
          [class.u-flip-rtl]="!expanded()"
          [name]="expanded() ? 'chevron-down' : 'chevron-right'"
          [size]="18"
        />
        <span class="label">{{ heading() }}</span>
        <span class="count u-numeric">{{ count() }}</span>
      </button>
    </h2>
    <div class="panel" role="region" [id]="panelId" [hidden]="!expanded()">
      <div class="cards"><ng-content /></div>
    </div>
  `,
  styles: `
    :host {
      display: block;
      overflow: hidden;
      border: 1px solid var(--color-divider);
      border-radius: var(--radius-xl);
      background: var(--color-surface);
      box-shadow: var(--shadow-sm);
    }

    .toggle {
      display: flex;
      width: 100%;
      align-items: center;
      gap: var(--space-2);
      padding: var(--space-4) var(--space-5);
      border: 0;
      background: var(--color-surface-hover);
      color: var(--color-primary);
      cursor: pointer;
      font-size: var(--text-lg);
      font-weight: 700;
      text-align: start;
    }

    .label {
      flex: 1;
    }

    .count {
      display: grid;
      min-width: 2.5rem;
      height: 2.5rem;
      place-items: center;
      padding-inline: var(--space-2);
      border-radius: var(--radius-pill);
      background: var(--color-primary-active);
      color: var(--color-on-primary);
      font-size: var(--text-md);
    }

    .panel {
      padding: var(--space-5);
    }

    .cards {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(24rem, 100%), 1fr));
      gap: var(--space-5);
    }
  `,
})
export class WorkflowTaskGroup {
  readonly heading = input.required<string>();
  readonly count = input.required<number>();
  readonly expanded = model(false);

  protected readonly panelId = uniqueId('task-group');
}
