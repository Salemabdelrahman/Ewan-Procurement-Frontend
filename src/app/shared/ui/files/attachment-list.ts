import { booleanAttribute, Component, inject, input, output, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { finalize } from 'rxjs';
import { IconButton } from '../button/icon-button';
import { Icon } from '../icon/icon';
import { Spinner } from '../spinner/spinner';
import { ToastService } from '../toast/toast-service';
import { FilePreviewService } from './file-preview-service';
import { fileIcon, FileItem, formatBytes, saveBlob } from './file.model';

/** Files that are already attached to a document. */
@Component({
  selector: 'app-attachment-list',
  imports: [Icon, IconButton, Spinner, TranslocoPipe],
  template: `
    <ul>
      @for (file of files(); track file.id) {
        <li>
          <app-icon [name]="icon(file.name)" [size]="22" />
          <button class="name" type="button" (click)="preview.open(files(), $index)">
            <bdi>{{ file.name }}</bdi>
          </button>
          @if (file.size !== undefined) {
            <span class="size u-ltr">{{ bytes(file.size) }}</span>
          }
          @if (busyId() === file.id) {
            <app-spinner />
          } @else {
            <button
              appIconButton
              icon="download"
              [label]="'common.download' | transloco"
              (click)="download(file)"
            ></button>
          }
          @if (removable()) {
            <button
              appIconButton
              icon="delete"
              danger
              [label]="'common.remove' | transloco"
              (click)="removed.emit(file)"
            ></button>
          }
        </li>
      } @empty {
        <li class="none">{{ 'ui.files.none' | transloco }}</li>
      }
    </ul>
  `,
  styles: `
    ul {
      display: grid;
      gap: var(--space-2);
    }

    li {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      min-height: 3rem;
      padding: var(--space-1) var(--space-3);
      border: 1px solid var(--color-divider);
      border-radius: var(--radius-md);
      color: var(--color-icon);
    }

    .name {
      flex: 1;
      min-width: 0;
      padding: 0;
      overflow: hidden;
      border: 0;
      background: transparent;
      color: var(--color-text);
      cursor: pointer;
      font-weight: 600;
      text-align: start;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .name:hover {
      color: var(--color-primary);
      text-decoration: underline;
    }

    .size,
    .none {
      color: var(--color-text-muted);
      font-size: var(--text-xs);
    }
  `,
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
