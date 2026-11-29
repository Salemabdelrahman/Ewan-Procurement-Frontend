import {
  Component,
  computed,
  contentChildren,
  Directive,
  ElementRef,
  inject,
  input,
  model,
  TemplateRef,
  viewChildren,
} from '@angular/core';
import { Directionality } from '@angular/cdk/bidi';
import { NgTemplateOutlet } from '@angular/common';
import { uniqueId } from '@shared/utils/uuid';

/** `<ng-template appTab="lines" label="…">content</ng-template>`; content renders when selected. */
@Directive({ selector: 'ng-template[appTab]' })
export class Tab {
  readonly appTab = input.required<string>();
  readonly label = input.required<string>();
  readonly count = input<number | null>(null);
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

@Component({
  selector: 'app-tabs',
  imports: [NgTemplateOutlet],
  template: `
    <div class="list" role="tablist" [attr.aria-label]="label() || null">
      @for (tab of tabs(); track tab.appTab()) {
        <button
          #button
          class="tab"
          type="button"
          role="tab"
          [id]="id + '-tab-' + tab.appTab()"
          [attr.aria-selected]="tab === current()"
          [attr.aria-controls]="id + '-panel'"
          [tabindex]="tab === current() ? 0 : -1"
          (click)="selected.set(tab.appTab())"
          (keydown)="onKeydown($event, $index)"
        >
          {{ tab.label() }}
          @if (tab.count() !== null) {
            <span class="count u-numeric">{{ tab.count() }}</span>
          }
        </button>
      }
    </div>
    @if (current(); as tab) {
      <div
        class="panel"
        role="tabpanel"
        tabindex="0"
        [id]="id + '-panel'"
        [attr.aria-labelledby]="id + '-tab-' + tab.appTab()"
      >
        <ng-container [ngTemplateOutlet]="tab.template" />
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
    }

    .list {
      display: flex;
      gap: var(--space-1);
      overflow-x: auto;
      border-block-end: 1px solid var(--color-divider);
    }

    .tab {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      padding: var(--space-3) var(--space-4);
      border: 0;
      border-block-end: 2px solid transparent;
      background: transparent;
      color: var(--color-text-muted);
      cursor: pointer;
      font-weight: 600;
      white-space: nowrap;
    }

    .tab:hover,
    .tab[aria-selected='true'] {
      color: var(--color-primary);
    }

    .tab[aria-selected='true'] {
      border-block-end-color: var(--color-primary);
    }

    .tab:focus-visible {
      outline-offset: -2px;
    }

    .count {
      padding-inline: var(--space-2);
      border-radius: var(--radius-pill);
      background: var(--color-primary-soft-strong);
      color: var(--color-primary-active);
      font-size: var(--text-xs);
    }

    .panel {
      padding-block-start: var(--space-4);
    }
  `,
})
export class Tabs {
  readonly label = input('');
  readonly selected = model<string | null>(null);

  protected readonly id = uniqueId('tabs');
  protected readonly tabs = contentChildren(Tab);
  protected readonly current = computed(
    () => this.tabs().find((tab) => tab.appTab() === this.selected()) ?? this.tabs().at(0),
  );
  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('button');
  private readonly direction = inject(Directionality);

  protected onKeydown(event: KeyboardEvent, index: number): void {
    const last = this.tabs().length - 1;
    const forward = this.direction.value === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const backward = this.direction.value === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    const target = {
      [forward]: index === last ? 0 : index + 1,
      [backward]: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (target !== undefined) {
      event.preventDefault();
      this.selected.set(this.tabs()[target].appTab());
      this.buttons()[target].nativeElement.focus();
    }
  }
}
