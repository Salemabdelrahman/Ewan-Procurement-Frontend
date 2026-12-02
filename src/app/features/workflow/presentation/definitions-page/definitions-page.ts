import { CdkConnectedOverlay, CdkOverlayOrigin, ConnectedPosition } from '@angular/cdk/overlay';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Badge } from '@shared/ui/badge/badge';
import { Button } from '@shared/ui/button/button';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { Icon } from '@shared/ui/icon/icon';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Spinner } from '@shared/ui/spinner/spinner';
import { EmptyState } from '@shared/ui/state/empty-state/empty-state';
import { ErrorState } from '@shared/ui/state/error-state/error-state';
import { ToastService } from '@shared/ui/toast/toast-service';
import { normalizeText } from '@shared/utils/normalize-text';
import { firstValueFrom } from 'rxjs';
import { WorkflowAdminGateway } from '../../application/workflow-admin-gateway';
import { RequestType, WorkflowDefinitionSummary } from '../../domain/workflow-admin.model';
import {
  DefinitionStepsData,
  DefinitionStepsDialog,
} from '../definition-steps-dialog/definition-steps-dialog';

const POSITIONS: ConnectedPosition[] = [
  { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 6 },
  { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -6 },
];

/** Every workflow: attach it to a request type and see its steps. */
@Component({
  selector: 'app-definitions-page',
  imports: [
    Badge,
    Button,
    CdkConnectedOverlay,
    CdkOverlayOrigin,
    EmptyState,
    ErrorState,
    Icon,
    PageHeader,
    RouterLink,
    Spinner,
    TranslocoPipe,
  ],
  templateUrl: './definitions-page.html',
  styleUrls: ['../styles/workflow-page.scss', './definitions-page.scss'],
})
export class DefinitionsPage {
  private readonly gateway = inject(WorkflowAdminGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toasts = inject(ToastService);

  protected readonly positions = POSITIONS;
  protected readonly definitions = rxResource({ stream: () => this.gateway.definitions() });
  protected readonly types = rxResource({ stream: () => this.gateway.requestTypes() });
  protected readonly assigningId = signal<string | null>(null);
  protected readonly typeQuery = signal('');
  protected readonly binding = signal(false);
  protected readonly filteredTypes = computed(() => {
    const query = normalizeText(this.typeQuery());
    const types = this.types.value() ?? [];
    return query ? types.filter((type) => normalizeText(type.name).includes(query)) : types;
  });

  protected toggleAssign(definition: WorkflowDefinitionSummary): void {
    this.typeQuery.set('');
    this.assigningId.update((id) => (id === definition.id ? null : definition.id));
  }

  protected async bind(definition: WorkflowDefinitionSummary, type: RequestType): Promise<void> {
    this.binding.set(true);
    try {
      await firstValueFrom(this.gateway.bindRequestType(definition.id, type.id));
      this.toasts.success('approvals.definitions.bound', {
        type: type.name,
        workflow: definition.name,
      });
      this.assigningId.set(null);
    } catch {
      this.toasts.error('approvals.definitions.bindFailed');
    } finally {
      this.binding.set(false);
    }
  }

  protected openSteps(definition: WorkflowDefinitionSummary): void {
    this.dialogs.open<void, DefinitionStepsData>(DefinitionStepsDialog, {
      data: { definition },
      size: 'lg',
    });
  }
}
