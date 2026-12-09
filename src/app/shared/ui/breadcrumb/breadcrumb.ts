import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Icon } from '../icon/icon';

export interface Crumb {
  readonly label: string;
  /** The current page has no link. */
  readonly link?: string;
}

@Component({
  selector: 'app-breadcrumb',
  imports: [Icon, RouterLink, TranslocoPipe],
  templateUrl: './breadcrumb.html',
  styleUrl: './breadcrumb.scss',
})
export class Breadcrumb {
  readonly items = input.required<readonly Crumb[]>();
}
