import { Component, effect, inject, input, output, signal } from '@angular/core';
import { Icon } from '@shared/ui/icon/icon';
import { fileIcon, FileItem, previewType } from '@shared/ui/files/file.model';
import { CatalogGateway } from '../../../application/catalog-gateway';

/** Small picture of an image on the server. The request needs the token, so `src` cannot be the API. */
@Component({
  selector: 'app-image-thumbnail',
  imports: [Icon],
  template: `
    <button
      type="button"
      [attr.aria-label]="file().name"
      [title]="file().name"
      (click)="opened.emit()"
    >
      @if (url(); as src) {
        <img alt="" [src]="src" />
      } @else {
        <app-icon [name]="icon(file().name)" [size]="28" />
      }
    </button>
  `,
  styleUrl: './image-thumbnail.scss',
})
export class ImageThumbnail {
  readonly file = input.required<FileItem>();
  readonly opened = output();

  private readonly gateway = inject(CatalogGateway);
  protected readonly icon = fileIcon;
  protected readonly url = signal<string | null>(null);

  constructor() {
    effect((onCleanup) => {
      const { id, name } = this.file();
      let url: string | null = null;
      const download = this.gateway.attachmentContent(id).subscribe({
        next: (blob) => {
          url = URL.createObjectURL(new Blob([blob], { type: previewType(name) }));
          this.url.set(url);
        },
        // The icon stays; opening the file shows the reason.
        error: () => undefined,
      });
      onCleanup(() => {
        download.unsubscribe();
        if (url) {
          URL.revokeObjectURL(url);
        }
        this.url.set(null);
      });
    });
  }
}
