import { DIALOG_DATA } from '@angular/cdk/dialog';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { DomSanitizer } from '@angular/platform-browser';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '../../button/button';
import { IconButton } from '../../button/icon-button/icon-button';
import { DialogShell } from '../../dialog/dialog-shell/dialog-shell';
import { Spinner } from '../../spinner/spinner';
import { EmptyState } from '../../state/empty-state/empty-state';
import { ErrorState } from '../../state/error-state/error-state';
import { fileIcon, FileItem, fileKind, previewType, saveBlob } from '../file.model';

export interface FilePreviewData {
  readonly files: readonly FileItem[];
  readonly index: number;
}

const ZOOM = { min: 0.25, max: 4, step: 0.25 };
const MAX_TEXT_BYTES = 512 * 1024;

@Component({
  selector: 'app-file-preview-dialog',
  imports: [Button, DialogShell, EmptyState, ErrorState, IconButton, Spinner, TranslocoPipe],
  templateUrl: './file-preview-dialog.html',
  styleUrl: './file-preview-dialog.scss',
  host: {
    '(keydown.arrowleft)': 'step($event, isRtl() ? 1 : -1)',
    '(keydown.arrowright)': 'step($event, isRtl() ? -1 : 1)',
  },
})
export class FilePreviewDialog {
  protected readonly data = inject<FilePreviewData>(DIALOG_DATA);
  protected readonly index = signal(this.data.index);
  protected readonly file = computed(() => this.data.files[this.index()]);
  protected readonly kind = computed(() => fileKind(this.file().name));
  protected readonly icon = computed(() => fileIcon(this.file().name));

  protected readonly blob = rxResource({
    params: () => this.file(),
    stream: ({ params }) => params.load(),
  });

  protected readonly zoom = signal(1);
  protected readonly rotation = signal(0);
  protected readonly zoomPercent = computed(() => Math.round(this.zoom() * 100));
  protected readonly transform = computed(
    () => `scale(${this.zoom()}) rotate(${this.rotation()}deg)`,
  );

  private readonly sanitizer = inject(DomSanitizer);
  private readonly objectUrl = signal<string | null>(null);
  protected readonly text = signal<string | null>(null);
  protected readonly imageUrl = computed(() => this.objectUrl());
  /** Safe to trust: the blob is ours and its type is forced to application/pdf. */
  protected readonly pdfUrl = computed(() => {
    const url = this.objectUrl();
    return url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
  });

  constructor() {
    effect((onCleanup) => {
      const blob = this.blob.hasValue() ? this.blob.value() : undefined;
      const { name } = untracked(this.file);
      const kind = fileKind(name);
      this.zoom.set(1);
      this.rotation.set(0);
      this.text.set(null);
      if (!blob) {
        return;
      }
      if (kind === 'image' || kind === 'pdf') {
        const url = URL.createObjectURL(new Blob([blob], { type: previewType(name) }));
        this.objectUrl.set(url);
        onCleanup(() => {
          URL.revokeObjectURL(url);
          this.objectUrl.set(null);
        });
      } else if (kind === 'text') {
        let current = true;
        onCleanup(() => (current = false));
        void blob
          .slice(0, MAX_TEXT_BYTES)
          .text()
          .then((text) => {
            if (current) {
              this.text.set(text);
            }
          });
      }
    });
  }

  protected isRtl(): boolean {
    return document.documentElement.dir === 'rtl';
  }

  protected step(event: Event | null, change: 1 | -1): void {
    const next = this.index() + change;
    if (next >= 0 && next < this.data.files.length) {
      event?.preventDefault();
      this.index.set(next);
    }
  }

  protected zoomBy(direction: 1 | -1): void {
    this.zoom.update((zoom) =>
      Math.min(ZOOM.max, Math.max(ZOOM.min, zoom + direction * ZOOM.step)),
    );
  }

  protected rotate(): void {
    this.rotation.update((degrees) => degrees + 90);
  }

  protected download(): void {
    if (this.blob.hasValue()) {
      saveBlob(this.blob.value(), this.file().name);
    }
  }
}
