import { booleanAttribute, Component, inject, input, output, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { finalize } from 'rxjs';
import { IconButton } from '../../button/icon-button/icon-button';
import { Icon } from '../../icon/icon';
import { Spinner } from '../../spinner/spinner';
import { ToastService } from '../../toast/toast-service';
import { FilePreviewService } from '../file-preview-service';
import { fileIcon, FileItem, formatBytes, saveBlob } from '../file.model';

/** Files that are already attached to a document. */
@Component({
  selector: 'app-attachment-list',
  imports: [Icon, IconButton, Spinner, TranslocoPipe],
  templateUrl: './attachment-list.html',
  styleUrl: './attachment-list.scss',
})
export class AttachmentList {
  readonly files = input.required<readonly FileItem[]>();
  readonly removable = input(false, { transform: booleanAttribute });
  readonly removed = output<FileItem>();

  protected readonly preview = inject(FilePreviewService);
  protected readonly busyId = signal<string | null>(null);
  protected readonly icon = fileIcon;
  protected readonly bytes = formatBytes;
  private readonly toasts = inject(ToastService);

  protected download(file: FileItem): void {
    this.busyId.set(file.id);
    file
      .load()
      .pipe(finalize(() => this.busyId.set(null)))
      .subscribe({
        next: (blob) => saveBlob(blob, file.name),
        error: () => this.toasts.error('ui.files.loadFailed'),
      });
  }
}
