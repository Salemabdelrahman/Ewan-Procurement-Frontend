import { inject, Injectable } from '@angular/core';
import { DialogService } from '../dialog/dialog-service';
import { FilePreviewData, FilePreviewDialog } from './file-preview-dialog/file-preview-dialog';
import { FileItem } from './file.model';

/** Opens the file viewer for one file or a set the user can step through. */
@Injectable({ providedIn: 'root' })
export class FilePreviewService {
  private readonly dialogs = inject(DialogService);

  open(files: readonly FileItem[], index = 0): void {
    if (files.length) {
      this.dialogs.open<void, FilePreviewData>(FilePreviewDialog, {
        data: { files, index },
        size: 'full',
      });
    }
  }
}
