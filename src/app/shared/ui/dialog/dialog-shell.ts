import { DialogRef } from '@angular/cdk/dialog';
import {
  afterNextRender,
  booleanAttribute,
  Component,
  ElementRef,
  inject,
  input,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { uniqueId } from '@shared/utils/uuid';
import { IconButton } from '../button/icon-button';
import { Icon } from '../icon/icon';
import { IconName } from '../icon/icon-registry';

/**
 * Header, scrolling body and footer used by every dialog and drawer.
 *
 * ```html
 * <app-dialog-shell [heading]="'…' | transloco">
 *   body
 *   <ng-container dialogActions><button appButton>…</button></ng-container>
 * </app-dialog-shell>
 * ```
 */
@Component({
  selector: 'app-dialog-shell',
  imports: [Icon, IconButton, TranslocoPipe],
  template: `
    <header class="header">
      @if (icon(); as name) {
        <app-icon class="header-icon" [class]="tone()" [name]="name" [size]="22" />
      }
      <h2 class="title" [id]="titleId">{{ heading() }}</h2>
      <ng-content select="[dialogTools]" />
      @if (closable()) {
        <button
          appIconButton
          icon="close"
          [label]="'common.close' | transloco"
          (click)="ref.close()"
        ></button>
      }
    </header>
    <div class="body" [class.body--flush]="flush()"><ng-content /></div>
    <footer class="footer"><ng-content select="[dialogActions]" /></footer>
  `,
  styleUrl: './dialog-shell.scss',
})
export class DialogShell {
  readonly heading = input.required<string>();
  readonly icon = input<IconName>();
  readonly tone = input<'brand' | 'danger' | 'warning' | 'info'>('brand');
  readonly closable = input(true, { transform: booleanAttribute });
  readonly flush = input(false, { transform: booleanAttribute });

  protected readonly ref = inject(DialogRef);
  protected readonly titleId = uniqueId('dialog-title');

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() =>
      host.closest('.cdk-dialog-container')?.setAttribute('aria-labelledby', this.titleId),
    );
  }
}
