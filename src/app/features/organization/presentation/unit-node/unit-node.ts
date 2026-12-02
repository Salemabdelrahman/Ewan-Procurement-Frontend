import { booleanAttribute, Component, computed, inject, input, output } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Badge } from '@shared/ui/badge/badge';
import { IconButton } from '@shared/ui/button/icon-button/icon-button';
import { Icon } from '@shared/ui/icon/icon';
import { localName, OrgUnit } from '../../domain/organization.model';

/** One unit with its children below it, on the management screen. Renders itself recursively. */
@Component({
  selector: 'app-unit-node',
  imports: [Badge, Icon, IconButton, TranslocoPipe, UnitNode],
  templateUrl: './unit-node.html',
  styleUrls: ['../styles/entity-card.scss', './unit-node.scss'],
})
export class UnitNode {
  readonly unit = input.required<OrgUnit>();
  readonly root = input(false, { transform: booleanAttribute });
  readonly edit = output<OrgUnit>();
  readonly addChild = output<OrgUnit>();

  private readonly language = inject(TranslocoService).activeLang;
  protected readonly name = computed(() => localName(this.unit(), this.language()));
}
