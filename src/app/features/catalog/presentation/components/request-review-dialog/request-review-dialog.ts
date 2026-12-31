import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { AttachmentList } from '@shared/ui/files/attachment-list/attachment-list';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { KeyValue } from '@shared/ui/key-value/key-value';
import { KeyValueList } from '@shared/ui/key-value/key-value-list/key-value-list';
import { SearchInput } from '@shared/ui/search-input/search-input';
import { firstValueFrom, Observable } from 'rxjs';
import { CatalogGateway } from '../../../application/catalog-gateway';
import { localName, ProductRequest } from '../../../domain/catalog.model';
import { FailureMessage, toFailureMessage } from '../../failure-message';
import { toFileItems } from '../../file-items';

export interface RequestReviewDialogData {
  readonly request: ProductRequest;
  readonly unitName: string;
  readonly categoryName: string;
}

export type ReviewResult = 'approved' | 'rejected';

/** Links a request to an active product and approves it, or rejects it with a reason. */
@Component({
  selector: 'app-request-review-dialog',
  imports: [
    Alert,
    AttachmentList,
    Button,
    DialogShell,
    KeyValue,
    KeyValueList,
    SearchInput,
    Select,
    TranslocoPipe,
  ],
  templateUrl: './request-review-dialog.html',
  styleUrl: '../../styles/form-dialog.scss',
})
export class RequestReviewDialog {
  protected readonly data = inject<RequestReviewDialogData>(DIALOG_DATA);
  private readonly gateway = inject(CatalogGateway);
  private readonly dialogs = inject(DialogService);
  private readonly language = inject(TranslocoService).activeLang;
  protected readonly ref = inject<DialogRef<ReviewResult>>(DialogRef);

  /** Starts with the requested name, to show at once whether the product already exists. */
  protected readonly search = signal(this.data.request.name);
  protected readonly productId = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected readonly products = rxResource({
    params: () => this.search(),
    stream: ({ params }) =>
      this.gateway.products({ search: params, status: 2, categoryId: null, page: 1, pageSize: 50 }),
  });
  protected readonly productOptions = computed<Option<string>[]>(() =>
    (this.products.hasValue() ? this.products.value().items : []).map((product) => ({
      value: product.id,
      label: localName(product, this.language()),
      description: product.code,
    })),
  );
  protected readonly attachments = rxResource({
    stream: () => this.gateway.attachments('ProductCreationRequest', this.data.request.id),
  });
  protected readonly files = computed(() =>
    this.attachments.hasValue() ? toFileItems(this.attachments.value(), this.gateway) : [],
  );
  /** Saved, but the server has not finished checking them. */
  protected readonly waiting = computed(() =>
    this.attachments.hasValue() ? this.attachments.value().length - this.files().length : 0,
  );
  protected readonly notFound = computed(
    () => this.products.hasValue() && this.products.value().items.length === 0,
  );

  protected onSearch(text: string): void {
    this.search.set(text);
    this.productId.set(null);
  }

  protected async approve(): Promise<void> {
    const productId = this.productId();
    if (productId !== null) {
      await this.save(this.gateway.approveRequest(this.data.request.id, productId), 'approved');
    }
  }

  protected async reject(): Promise<void> {
    const reason = await this.dialogs.askReason({
      titleKey: 'catalog.requests.reject',
      messageKey: 'catalog.requests.rejectHint',
      labelKey: 'catalog.requests.rejectionReason',
      confirmKey: 'catalog.requests.reject',
      tone: 'danger',
    });
    if (reason) {
      await this.save(this.gateway.rejectRequest(this.data.request.id, reason), 'rejected');
    }
  }

  private async save(action: Observable<void>, result: ReviewResult): Promise<void> {
    this.saving.set(true);
    this.failure.set(null);
    try {
      await firstValueFrom(action);
      this.ref.close(result);
    } catch (error) {
      this.failure.set(toFailureMessage(mapHttpError(error)));
    } finally {
      this.saving.set(false);
    }
  }
}
