import { Component, input } from '@angular/core';

/** Placeholder with the size of the content that is loading. */
@Component({
  selector: 'app-skeleton',
  templateUrl: './skeleton.html',
  styleUrl: './skeleton.scss',
  host: {
    'aria-hidden': 'true',
    '[style.inline-size]': 'width()',
    '[style.block-size]': 'height()',
  },
})
export class Skeleton {
  readonly width = input('100%');
  readonly height = input('1rem');
}
