import { Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Card } from '@shared/ui/card/card';
import { FilePreviewService } from '@shared/ui/files/file-preview-service';
import { FileUpload, Uploader, UploadItem } from '@shared/ui/files/file-upload/file-upload';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { ErrorState } from '@shared/ui/state/error-state/error-state';
import { map, tap } from 'rxjs';
import { CatalogGateway } from '../../../application/catalog-gateway';
import { CatalogAccess } from '../../catalog-access';
import { toFileItems } from '../../file-items';
import { ImageThumbnail } from '../image-thumbnail/image-thumbnail';

/** Pictures of the product. Each chosen picture is saved at once. */
@Component({
  selector: 'app-product-images-card',
  imports: [Alert, Card, ErrorState, FileUpload, ImageThumbnail, Skeleton, TranslocoPipe],
  templateUrl: './product-images-card.html',
  styleUrl: './product-images-card.scss',
})
export class ProductImagesCard {
  readonly productId = input.required<string>();

  private readonly gateway = inject(CatalogGateway);
  protected readonly preview = inject(FilePreviewService);
  protected readonly canManage = inject(CatalogAccess).canManage;

  protected readonly images = rxResource({
    params: () => this.productId(),
    stream: ({ params }) => this.gateway.attachments('Product', params),
  });
  private readonly list = computed(() => (this.images.hasValue() ? this.images.value() : []));
  protected readonly files = computed(() => toFileItems(this.list(), this.gateway));
  /** Saved, but the server has not finished checking them. */
  protected readonly waiting = computed(() => this.list().length - this.files().length);

  /** Files that failed or are still on their way; saved ones move to the gallery. */
  protected readonly uploads = signal<readonly UploadItem[]>([]);
  protected readonly uploader: Uploader = (file) =>
    this.gateway.uploadAttachment('Product', this.productId(), file).pipe(
      tap(() => this.images.reload()),
      map((fileId) => ({ kind: 'done', fileId })),
    );

  protected onUploads(items: readonly UploadItem[]): void {
    this.uploads.set(items.filter((item) => item.status !== 'done'));
  }
}
