import { Component, input } from '@angular/core';
import { Breadcrumb, Crumb } from '../breadcrumb/breadcrumb';

/** Top of every page: breadcrumb, title and actions. */
@Component({
  selector: 'app-page-header',
  imports: [Breadcrumb],
  templateUrl: './page-header.html',
  styleUrl: './page-header.scss',
})
export class PageHeader {
  readonly heading = input.required<string>();
  readonly subheading = input('');
  readonly crumbs = input<readonly Crumb[]>([]);
}
