import { Component, signal } from '@angular/core';
import { Money } from '@shared/business/amounts/money';
import { Quantity } from '@shared/business/amounts/quantity';
import { DocumentStatus, STATUS_TONE } from '@shared/business/document-status/document-status';
import { DocumentStatusBadge } from '@shared/business/document-status/document-status-badge';
import {
  IntegrationState,
  IntegrationStatus,
} from '@shared/business/integration-status/integration-status';
import { MaskedValue } from '@shared/business/masked-value/masked-value';
import { QuantityBreakdown } from '@shared/business/quantity-breakdown/quantity-breakdown';
import { LineQuantities } from '@shared/business/quantity-breakdown/quantity-breakdown.model';
import { ApprovalActions } from '@shared/business/workflow/approval-actions';
import { WorkflowTimeline } from '@shared/business/workflow/workflow-timeline';
import {
  WorkflowDecisionEvent,
  WorkflowHistoryEntry,
} from '@shared/business/workflow/workflow.model';
import { Card } from '@shared/ui/card/card';

@Component({
  selector: 'app-business-section',
  imports: [
    ApprovalActions,
    Card,
    DocumentStatusBadge,
    IntegrationStatus,
    MaskedValue,
    Money,
    Quantity,
    QuantityBreakdown,
    WorkflowTimeline,
  ],
  template: `
    <app-card heading="Document status">
      <div class="row">
        @for (status of statuses; track status) {
          <app-document-status-badge [status]="status" />
        }
      </div>
    </app-card>
    <app-card heading="Integration status">
      <div class="row">
        @for (state of integration; track state) {
          <app-integration-status [state]="state" />
        }
      </div>
    </app-card>
    <app-card heading="Quantities of one line (README: requested 10, available 4)">
      <app-quantity-breakdown unit="PCS" [line]="line" />
    </app-card>
    <app-card heading="Amounts and masked IBAN">
      <div class="row">
        <app-money [amount]="12500.5" />
        <app-quantity [value]="12.25" unit="KG" />
        <app-masked-value value="SA03 8000 0000 6080 1016 7519" revealable />
      </div>
    </app-card>
    <app-card heading="Approval">
      <app-approval-actions [allowed]="['approve', 'return', 'reject']" (decided)="add($event)" />
      <div class="timeline"><app-workflow-timeline [entries]="history()" /></div>
    </app-card>
  `,
  styleUrl: './section.scss',
  styles: `
    .timeline {
      margin-block-start: var(--space-5);
    }
  `,
})
export class BusinessSection {
  protected readonly statuses = Object.keys(STATUS_TONE) as DocumentStatus[];
  protected readonly integration: readonly IntegrationState[] = [
    'committed',
    'queued',
    'acknowledged',
    'reconciled',
    'failed',
  ];
  protected readonly line: LineQuantities = {
    requested: 10,
    reserved: 1,
    issued: 3,
    purchaseDemand: 6,
    onOrder: 6,
    received: 0,
    cancelled: 0,
  };
  protected readonly history = signal<readonly WorkflowHistoryEntry[]>([
    {
      id: '1',
      kind: 'submit',
      stage: 'طلب الاحتياج',
      actor: 'أحمد علي',
      occurredAt: '2026-11-20T08:30:00Z',
    },
    {
      id: '2',
      kind: 'return',
      stage: 'المدير المباشر',
      actor: 'سارة محمد',
      onBehalfOf: 'خالد عمر',
      comment: 'يرجى إضافة المواصفات الفنية.',
      occurredAt: '2026-11-20T11:05:00Z',
    },
  ]);

  protected add({ decision, comment }: WorkflowDecisionEvent): void {
    this.history.update((entries) => [
      ...entries,
      {
        id: String(entries.length + 1),
        kind: decision,
        stage: 'الميزانية',
        actor: 'Demo User',
        comment,
        occurredAt: new Date().toISOString(),
      },
    ]);
  }
}
