import { Component } from '@angular/core';
import { Alert } from '@shared/ui/alert/alert';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { ProgressBar } from '@shared/ui/progress-bar/progress-bar';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { Spinner } from '@shared/ui/spinner/spinner';
import { EmptyState } from '@shared/ui/state/empty-state/empty-state';
import { ErrorState } from '@shared/ui/state/error-state/error-state';

@Component({
  selector: 'app-feedback-section',
  imports: [Alert, Badge, Button, Card, EmptyState, ErrorState, ProgressBar, Skeleton, Spinner],
  templateUrl: './feedback-section.html',
  styleUrls: ['../styles/section.scss', './feedback-section.scss'],
})
export class FeedbackSection {}
