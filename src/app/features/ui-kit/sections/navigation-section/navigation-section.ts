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
  templateUrl: './navigation-section.html',
  styleUrl: '../styles/section.scss',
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
