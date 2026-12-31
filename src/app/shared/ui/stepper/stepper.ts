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
  templateUrl: './stepper.html',
  styleUrl: './stepper.scss',
})
export class Stepper {
  readonly steps = input.required<readonly Step[]>();
}
