import { Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Badge } from '@shared/ui/badge/badge';
import { DocumentStatus, STATUS_TONE } from './document-status';

@Component({
  selector: 'app-document-status-badge',
  imports: [Badge, TranslocoPipe],
  template: `<app-badge [tone]="tone()">{{ 'status.' + status() | transloco }}</app-badge>`,
})
export class DocumentStatusBadge {
  readonly status = input.required<DocumentStatus>();

  protected readonly tone = computed(() => STATUS_TONE[this.status()]);
}
