import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { Component, input, output, TemplateRef, viewChild } from '@angular/core';
import { Icon } from '../icon/icon';
import { IconName } from '../icon/icon-registry';

export interface MenuItem {
  readonly id: string;
  readonly label: string;
  readonly icon?: IconName;
  readonly disabled?: boolean;
  readonly danger?: boolean;
}

/** Opens a menu: `<button [cdkMenuTriggerFor]="menu.template()">` + `<app-menu #menu …/>`. */
export const MenuTrigger = CdkMenuTrigger;

@Component({
  selector: 'app-menu',
  imports: [CdkMenu, CdkMenuItem, Icon],
  templateUrl: './menu.html',
})
export class Menu {
  readonly items = input.required<readonly MenuItem[]>();
  readonly selected = output<string>();

  readonly template = viewChild.required<TemplateRef<unknown>>('template');
}
