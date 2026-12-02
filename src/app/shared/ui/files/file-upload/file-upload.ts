import {
  booleanAttribute,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { uniqueId } from '@shared/utils/uuid';
import { Observable, of, Subscription } from 'rxjs';
import { IconButton } from '../../button/icon-button/icon-button';
import { FieldControl } from '../../forms/field-control';
import { FormFieldLayout } from '../../forms/form-field/form-field';
import { Icon } from '../../icon/icon';
import { ProgressBar } from '../../progress-bar/progress-bar';
import { FilePreviewService } from '../file-preview-service';
import { FileProblem, validateFile } from '../file-validation';
import { fileIcon, FileItem, formatBytes } from '../file.model';

/** Progress from 0 to 100, then the id the server gave to the file. */
export type UploadEvent =
  | { readonly kind: 'progress'; readonly percent: number }
  | { readonly kind: 'done'; readonly fileId: string };

export type Uploader = (file: File) => Observable<UploadEvent>;

export interface UploadItem {
  readonly id: string;
  readonly file: File;
  readonly status: 'checking' | 'rejected' | 'ready' | 'uploading' | 'done' | 'failed';
  readonly percent: number;
  readonly problem?: FileProblem;
  readonly fileId?: string;
}

/**
 * Drop zone with a list of files. With an `uploader` each file is sent at once;
 * without it the files stay `ready` and the page sends them with its form.
 */
@Component({
  selector: 'app-file-upload',
  imports: [FormFieldLayout, Icon, IconButton, ProgressBar, TranslocoPipe],
  templateUrl: './file-upload.html',
  styleUrl: './file-upload.scss',
})
export class FileUpload extends FieldControl implements FormValueControl<readonly UploadItem[]> {
  readonly value = model<readonly UploadItem[]>([]);
  readonly extensions = input<readonly string[]>(['pdf', 'png', 'jpg', 'jpeg', 'docx', 'xlsx']);
  readonly maxSizeMb = input(10);
  readonly maxFiles = input(10);
  readonly multiple = input(true, { transform: booleanAttribute });
  readonly uploader = input<Uploader>();

  protected readonly dragging = signal(false);
  protected readonly tooMany = signal(false);
  protected readonly icon = fileIcon;
  protected readonly bytes = formatBytes;
  protected readonly accept = computed(() =>
    this.extensions()
      .map((extension) => `.${extension}`)
      .join(','),
  );
  protected readonly extensionList = computed(() => this.extensions().join(', ').toUpperCase());

  private readonly preview = inject(FilePreviewService);
  private readonly uploads = new Map<string, Subscription>();

  constructor() {
    super();
    inject(DestroyRef).onDestroy(() => this.uploads.forEach((upload) => upload.unsubscribe()));
  }

  protected onPicked(picker: HTMLInputElement): void {
    void this.add([...(picker.files ?? [])]);
    // Otherwise choosing the same file again does not fire `change`.
    picker.value = '';
    this.touch.emit();
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    if (!this.disabled()) {
      void this.add([...(event.dataTransfer?.files ?? [])]);
      this.touch.emit();
    }
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(!this.disabled());
  }

  protected open(item: UploadItem): void {
    const files = this.value().filter((entry) => entry.status !== 'rejected');
    this.preview.open(files.map(toFileItem), files.indexOf(item));
  }

  protected remove(item: UploadItem): void {
    this.uploads.get(item.id)?.unsubscribe();
    this.uploads.delete(item.id);
    this.value.update((items) => items.filter((entry) => entry.id !== item.id));
    this.tooMany.set(false);
  }

  protected upload(item: UploadItem): void {
    const uploader = this.uploader();
    if (!uploader) {
      this.patch(item.id, { status: 'ready' });
      return;
    }
    this.patch(item.id, { status: 'uploading', percent: 0 });
    this.uploads.set(
      item.id,
      uploader(item.file).subscribe({
        next: (event) =>
          this.patch(
            item.id,
            event.kind === 'progress'
              ? { percent: event.percent }
              : { status: 'done', percent: 100, fileId: event.fileId },
          ),
        error: () => this.patch(item.id, { status: 'failed' }),
      }),
    );
  }

  private async add(files: readonly File[]): Promise<void> {
    const room = this.multiple() ? this.maxFiles() - this.value().length : 1;
    const accepted = files.slice(0, Math.max(0, room));
    this.tooMany.set(accepted.length < files.length);
    if (!this.multiple() && accepted.length) {
      this.value().forEach((item) => this.remove(item));
    }
    const items = accepted.map<UploadItem>((file) => ({
      id: uniqueId('upload'),
      file,
      status: 'checking',
      percent: 0,
    }));
    this.value.update((current) => [...current, ...items]);

    await Promise.all(
      items.map(async (item) => {
        const problem = await validateFile(item.file, {
          extensions: this.extensions(),
          maxSizeMb: this.maxSizeMb(),
        });
        // The user may have removed it while it was being checked.
        if (!this.value().some((entry) => entry.id === item.id)) {
          return;
        }
        if (problem) {
          this.patch(item.id, { status: 'rejected', problem });
        } else {
          this.upload(item);
        }
      }),
    );
  }

  private patch(id: string, change: Partial<UploadItem>): void {
    this.value.update((items) =>
      items.map((item) => (item.id === id ? { ...item, ...change } : item)),
    );
  }
}

function toFileItem(item: UploadItem): FileItem {
  return {
    id: item.id,
    name: item.file.name,
    size: item.file.size,
    load: () => of(item.file),
  };
}
