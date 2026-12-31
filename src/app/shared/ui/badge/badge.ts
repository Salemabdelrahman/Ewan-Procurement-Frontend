import { Component, input } from '@angular/core';
import { Tone } from '@shared/models/tone';

@Component({
  selector: 'app-badge',
  templateUrl: './badge.html',
  styleUrl: './badge.scss',
  host: { '[class]': 'tone()' },
})
export class Badge {
  readonly tone = input<Tone>('neutral');
}
