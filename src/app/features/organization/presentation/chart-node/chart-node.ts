import { Component, computed, inject, input, output } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Icon } from '@shared/ui/icon/icon';
import { localName, OrgUnit } from '../../domain/organization.model';
import { OrgTreeIndex, TreeSearch } from '../../domain/org-tree';

/** One unit of the read-only chart. Renders itself for its children. */
@Component({
  selector: 'app-chart-node',
  imports: [ChartNode, Icon, TranslocoPipe],
  templateUrl: './chart-node.html',
  styleUrl: './chart-node.scss',
})
export class ChartNode {
  readonly unit = input.required<OrgUnit>();
  readonly index = input.required<OrgTreeIndex>();
  readonly expanded = input.required<ReadonlySet<string>>();
  readonly search = input<TreeSearch | null>(null);
  readonly selectedId = input<string | null>(null);
  readonly selected = output<OrgUnit>();
  readonly toggled = output<OrgUnit>();

  private readonly language = inject(TranslocoService).activeLang;
  protected readonly name = computed(() => localName(this.unit(), this.language()));
  protected readonly own = computed(() => this.index().ownCount.get(this.unit().id) ?? 0);
  protected readonly total = computed(() => this.index().totalCount.get(this.unit().id) ?? 0);
  /** While searching, branches without a match are hidden and the path to a match is open. */
  protected readonly visible = computed(() => {
    const search = this.search();
    return !search || search.matched.has(this.unit().id) || search.path.has(this.unit().id);
  });
  protected readonly open = computed(
    () => this.expanded().has(this.unit().id) || !!this.search()?.path.has(this.unit().id),
  );
}
