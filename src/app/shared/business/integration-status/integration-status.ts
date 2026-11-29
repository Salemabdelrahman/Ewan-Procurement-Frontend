import { Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Tone } from '@shared/models/tone';
import { Badge } from '@shared/ui/badge/badge';

/** A posting has four separate stages. "Saved" does not mean that finance received it. */
export type IntegrationState = 'committed' | 'queued' | 'acknowledged' | 'reconciled' | 'failed';

const TONE: Readonly<Record<IntegrationState, Tone>> = {
  committed: 'neutral',
  queued: 'warning',
  acknowledged: 'info',
  reconciled: 'success',
  failed: 'danger',
};

@Component({
  selector: 'app-integration-status',
  imports: [Badge, TranslocoPipe],
  template: `<app-badge [tone]="tone()">{{ 'integration.' + state() | transloco }}</app-badge>`,
})
export class IntegrationStatus {
  readonly state = input.required<IntegrationState>();

  protected readonly tone = computed(() => TONE[this.state()]);
}
