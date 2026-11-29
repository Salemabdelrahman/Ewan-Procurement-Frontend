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
  template: `
    <ng-template #template>
      <div class="app-menu-panel" cdkMenu>
        <ng-content />
        @for (item of items(); track item.id) {
          <button
            class="app-menu-item"
            type="button"
            cdkMenuItem
            [class.app-menu-item--danger]="item.danger"
            [cdkMenuItemDisabled]="item.disabled ?? false"
            (cdkMenuItemTriggered)="selected.emit(item.id)"
          >
            @if (item.icon; as icon) {
              <app-icon [name]="icon" [size]="16" />
            }
            {{ item.label }}
          </button>
        }
      </div>
    </ng-template>
  `,
})
export class Menu {
  readonly items = input.required<readonly MenuItem[]>();
  readonly selected = output<string>();

  readonly template = viewChild.required<TemplateRef<unknown>>('template');
}
