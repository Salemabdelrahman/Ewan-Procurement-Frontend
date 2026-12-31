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
  templateUrl: './tabs.html',
  styleUrl: './tabs.scss',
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
