import { Component } from '@angular/core';
import { Alert } from '@shared/ui/alert/alert';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { ProgressBar } from '@shared/ui/progress-bar/progress-bar';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { Spinner } from '@shared/ui/spinner/spinner';
import { EmptyState } from '@shared/ui/state/empty-state';
import { ErrorState } from '@shared/ui/state/error-state';

@Component({
  selector: 'app-feedback-section',
  imports: [Alert, Badge, Button, Card, EmptyState, ErrorState, ProgressBar, Skeleton, Spinner],
  template: `
    <app-card heading="Alerts">
      <div class="grid">
        <app-alert tone="info" heading="Info">Message text</app-alert>
        <app-alert tone="success" heading="Success">Message text</app-alert>
        <app-alert tone="warning" heading="Warning">Message text</app-alert>
        <app-alert tone="danger" heading="Danger">Message text</app-alert>
      </div>
    </app-card>
    <app-card heading="Badges and progress">
      <div class="row">
        <app-badge>Neutral</app-badge>
        <app-badge tone="brand">Brand</app-badge>
        <app-badge tone="info">Info</app-badge>
        <app-badge tone="success">Success</app-badge>
        <app-badge tone="warning">Warning</app-badge>
        <app-badge tone="danger">Danger</app-badge>
        <app-spinner />
      </div>
      <div class="grid bars">
        <app-progress-bar label="Upload" [value]="60" />
        <app-progress-bar label="Working" />
        <app-skeleton height="2rem" />
      </div>
    </app-card>
    <div class="grid">
      <app-card>
        <app-empty-state heading="Empty state" message="Explains what to do next.">
          <button appButton type="button" variant="primary" icon="plus">Add</button>
        </app-empty-state>
      </app-card>
      <app-card><app-error-state /></app-card>
    </div>
  `,
  styleUrl: './section.scss',
  styles: `
    .bars {
      margin-block-start: var(--space-4);
    }
  `,
})
export class FeedbackSection {}
