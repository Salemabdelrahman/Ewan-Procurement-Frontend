import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { Component, DestroyRef, Directive, ElementRef, inject, input, signal } from '@angular/core';
import { uniqueId } from '@shared/utils/uuid';

@Component({
  selector: 'app-tooltip-content',
  templateUrl: './tooltip.html',
  host: { class: 'app-tooltip', role: 'tooltip', '[id]': 'id()' },
})
export class TooltipContent {
  readonly text = signal('');
  readonly id = signal('');
}

/** Extra explanation on hover and keyboard focus. Never put essential information only here. */
@Directive({
  selector: '[appTooltip]',
  host: {
    '[attr.aria-describedby]': 'shownId()',
    '(mouseenter)': 'show()',
    '(mouseleave)': 'hide()',
    '(focusin)': 'show()',
    '(focusout)': 'hide()',
    '(keydown.escape)': 'hide()',
  },
})
export class Tooltip {
  readonly appTooltip = input.required<string>();

  protected readonly shownId = signal<string | null>(null);
  private readonly overlay = inject(Overlay);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private ref: OverlayRef | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.ref?.dispose());
  }

  protected show(): void {
    if (!this.appTooltip() || this.ref?.hasAttached()) {
      return;
    }
    this.ref ??= this.overlay.create({
      scrollStrategy: this.overlay.scrollStrategies.close(),
      positionStrategy: this.overlay
        .position()
        .flexibleConnectedTo(this.element)
        .withPositions([
          {
            originX: 'center',
            originY: 'top',
            overlayX: 'center',
            overlayY: 'bottom',
            offsetY: -6,
          },
          { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top', offsetY: 6 },
        ]),
    });
    const id = uniqueId('tooltip');
    const content = this.ref.attach(new ComponentPortal(TooltipContent));
    content.instance.text.set(this.appTooltip());
    content.instance.id.set(id);
    this.shownId.set(id);
  }

  protected hide(): void {
    this.ref?.detach();
    this.shownId.set(null);
  }
}
