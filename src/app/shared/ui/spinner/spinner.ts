import { Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-spinner',
  imports: [TranslocoPipe],
  templateUrl: './spinner.html',
  styleUrl: './spinner.scss',
  host: { role: 'status' },
})
export class Spinner {
  readonly size = input(20);
}
