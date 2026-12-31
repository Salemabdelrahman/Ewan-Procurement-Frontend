import { Component, computed, inject } from '@angular/core';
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
import { WorkflowAdminGateway } from '../../application/workflow-admin-gateway';
import { documentTypeKey } from '../../domain/document-type';
import { DefinitionSummary } from '../../domain/workflow-admin.model';
import {
  DefinitionStepsData,
  DefinitionStepsDialog,
} from '../definition-steps-dialog/definition-steps-dialog';

@Component({
  selector: 'app-definitions-page',
  imports: [
    Badge,
    Button,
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

  protected readonly definitions = rxResource({ stream: () => this.gateway.definitions() });
  protected readonly access = rxResource({ stream: () => this.gateway.canManage() });
  private readonly types = rxResource({ stream: () => this.gateway.documentTypes() });

  protected readonly canManage = computed(() => this.access.hasValue() && this.access.value());
  protected readonly cards = computed(() =>
    (this.definitions.hasValue() ? this.definitions.value() : []).map((definition) => ({
      ...definition,
      typeKey: documentTypeKey(definition.documentType),
    })),
  );
  protected readonly missingTypes = computed(() => {
    if (!this.types.hasValue() || !this.definitions.hasValue()) {
      return [];
    }
    const defined = new Set(this.definitions.value().map((item) => item.documentType));
    return this.types
      .value()
      .filter((type) => !defined.has(type))
      .map((type) => ({ type, labelKey: documentTypeKey(type) }));
  });

  protected openSteps(definition: DefinitionSummary): void {
    this.dialogs.open<void, DefinitionStepsData>(DefinitionStepsDialog, {
      data: { definition },
      size: 'lg',
    });
  }
}
