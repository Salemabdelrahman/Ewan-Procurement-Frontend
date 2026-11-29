import { Component } from '@angular/core';
import { Avatar } from '@shared/ui/avatar/avatar';
import { Card } from '@shared/ui/card/card';
import { Icon } from '@shared/ui/icon/icon';
import { IconName, ICONS } from '@shared/ui/icon/icon-registry';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Step, Stepper } from '@shared/ui/stepper/stepper';
import { Tab, Tabs } from '@shared/ui/tabs/tabs';
import { Button } from '@shared/ui/button/button';

@Component({
  selector: 'app-navigation-section',
  imports: [Avatar, Button, Card, Icon, PageHeader, Stepper, Tab, Tabs],
  template: `
    <app-card>
      <app-page-header
        heading="Page header"
        subheading="With breadcrumb and actions"
        [crumbs]="crumbs"
      >
        <button appButton type="button" variant="primary" icon="plus">New</button>
      </app-page-header>
      <app-stepper [steps]="steps" />
    </app-card>
    <app-card heading="Tabs">
      <app-tabs label="Sample">
        <ng-template appTab="lines" label="Lines" [count]="3">First tab</ng-template>
        <ng-template appTab="history" label="History">Second tab</ng-template>
      </app-tabs>
    </app-card>
    <app-card heading="Avatar and icons">
      <div class="row">
        <app-avatar name="أحمد علي" />
        <app-avatar name="Demo User" />
        @for (name of icons; track name) {
          <app-icon [name]="name" [size]="22" [title]="name" />
        }
      </div>
    </app-card>
  `,
  styleUrl: './section.scss',
})
export class NavigationSection {
  protected readonly icons = Object.keys(ICONS) as IconName[];
  protected readonly crumbs = [
    { label: 'Home', link: '/' },
    { label: 'Requisitions', link: '/requisitions' },
    { label: 'PR-2026-0001' },
  ];
  protected readonly steps: readonly Step[] = [
    { label: 'Request', description: '01/11/2026', state: 'done' },
    { label: 'Manager', state: 'done' },
    { label: 'Budget', state: 'current' },
    { label: 'Warehouse', state: 'upcoming' },
  ];
}
