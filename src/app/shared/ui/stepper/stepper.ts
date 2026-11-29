import { Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Icon } from '../icon/icon';

export interface Step {
  readonly label: string;
  readonly description?: string;
  readonly state: 'done' | 'current' | 'upcoming' | 'error';
}

/** Progress of a document through its stages. Display only. */
@Component({
  selector: 'app-stepper',
  imports: [Icon, TranslocoPipe],
  template: `
    <ol>
      @for (step of steps(); track $index) {
        <li [class]="step.state" [attr.aria-current]="step.state === 'current' ? 'step' : null">
          <span class="marker">
            @switch (step.state) {
              @case ('done') {
                <app-icon name="check" [size]="16" />
              }
              @case ('error') {
                <app-icon name="close" [size]="16" />
              }
              @default {
                {{ $index + 1 }}
              }
            }
          </span>
          <span class="texts">
            <span class="label">{{ step.label }}</span>
            <span class="u-visually-hidden">{{ 'ui.stepper.' + step.state | transloco }}</span>
            @if (step.description) {
              <small>{{ step.description }}</small>
            }
          </span>
        </li>
      }
    </ol>
  `,
  styles: `
    ol {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3) 0;
    }

    li {
      position: relative;
      display: flex;
      flex: 1;
      min-width: 8rem;
      flex-direction: column;
      align-items: center;
      gap: var(--space-2);
      text-align: center;
    }

    li:not(:first-child)::before {
      position: absolute;
      height: 2px;
      background: var(--color-border);
      content: '';
      inset-block-start: 1rem;
      inset-inline: calc(-50% + 1.25rem) calc(50% + 1.25rem);
    }

    li:is(.done, .current, .error):not(:first-child)::before {
      background: var(--color-primary);
    }

    .marker {
      display: grid;
      width: 2rem;
      height: 2rem;
      place-items: center;
      border: 2px solid var(--color-border);
      border-radius: 50%;
      background: var(--color-surface);
      color: var(--color-text-muted);
      font-weight: 700;
    }

    .done .marker {
      border-color: var(--color-primary);
      background: var(--color-primary);
      color: var(--color-on-primary);
    }

    .current .marker {
      border-color: var(--color-primary);
      color: var(--color-primary);
      box-shadow: var(--focus-ring);
    }

    .error .marker {
      border-color: var(--color-danger-text);
      background: var(--color-danger-text);
      color: var(--color-on-primary);
    }

    .label {
      display: block;
      font-size: var(--text-sm);
      font-weight: 600;
    }

    .upcoming .label,
    small {
      color: var(--color-text-muted);
    }
  `,
})
export class Stepper {
  readonly steps = input.required<readonly Step[]>();
}
