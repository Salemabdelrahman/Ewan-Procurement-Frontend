import { Directionality } from '@angular/cdk/bidi';
import { Component, computed, ElementRef, inject, input, model, viewChildren } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { localName, LocalizedName, WorkflowStageGroup } from './workflow.model';

interface TabItem {
  readonly id: string;
  readonly label: string;
}

/**
 * Stages of a workflow as tabs. The selected stage filters the list below it,
 * so the tabs control that list (`controls` is the id of the list region).
 */
@Component({
  selector: 'app-workflow-stage-tabs',
  imports: [TranslocoPipe],
  template: `
    @if (layout() === 'grouped') {
      <div class="row row--groups" role="tablist" [attr.aria-label]="'workflow.groups' | transloco">
        @for (tab of groupTabs(); track tab.id) {
          <button
            #groupButton
            class="tab tab--group"
            type="button"
            role="tab"
            [attr.aria-selected]="tab.id === groupId()"
            [tabindex]="tab.id === groupId() ? 0 : -1"
            (click)="groupId.set(tab.id)"
            (keydown)="onKeydown($event, groupTabs(), groupId(), 'group')"
          >
            {{ tab.label }}
          </button>
        }
      </div>
    }
    <div class="row" role="tablist" [attr.aria-label]="'workflow.stages' | transloco">
      @for (tab of stageTabs(); track tab.id) {
        <button
          #stageButton
          class="tab"
          type="button"
          role="tab"
          [attr.aria-selected]="tab.id === stageId()"
          [attr.aria-controls]="controls() || null"
          [tabindex]="tab.id === stageId() ? 0 : -1"
          (click)="stageId.set(tab.id)"
          (keydown)="onKeydown($event, stageTabs(), stageId(), 'stage')"
        >
          {{ tab.label }}
        </button>
      }
    </div>
  `,
  styleUrl: './workflow-stage-tabs.scss',
})
export class WorkflowStageTabs {
  readonly groups = input.required<readonly WorkflowStageGroup[]>();
  readonly layout = input<'flat' | 'grouped'>('flat');
  /** Id of the element whose content the stages filter. */
  readonly controls = input('');
  readonly groupId = model<string | null>(null);
  readonly stageId = model<string | null>(null);

  private readonly language = inject(TranslocoService).activeLang;
  private readonly direction = inject(Directionality);
  private readonly groupButtons = viewChildren<ElementRef<HTMLButtonElement>>('groupButton');
  private readonly stageButtons = viewChildren<ElementRef<HTMLButtonElement>>('stageButton');

  protected readonly groupTabs = computed(() => this.groups().map((group) => this.tab(group)));
  protected readonly stageTabs = computed(() => {
    const group = this.groups().find((item) => item.id === this.groupId()) ?? this.groups().at(0);
    return (group?.stages ?? []).map((stage) => this.tab(stage));
  });

  protected onKeydown(
    event: KeyboardEvent,
    tabs: readonly TabItem[],
    current: string | null,
    row: 'group' | 'stage',
  ): void {
    const index = tabs.findIndex((tab) => tab.id === current);
    const last = tabs.length - 1;
    const forward = this.direction.value === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const backward = this.direction.value === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    const target = {
      [forward]: index >= last ? 0 : index + 1,
      [backward]: index <= 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (target === undefined || !tabs[target]) {
      return;
    }
    event.preventDefault();
    (row === 'group' ? this.groupId : this.stageId).set(tabs[target].id);
    (row === 'group' ? this.groupButtons : this.stageButtons)()[target]?.nativeElement.focus();
  }

  private tab(item: LocalizedName & { readonly id: string }): TabItem {
    return { id: item.id, label: localName(item, this.language()) };
  }
}
