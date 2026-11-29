import { Component, signal } from '@angular/core';
import { Card } from '@shared/ui/card/card';
import { AttachmentList } from '@shared/ui/files/attachment-list';
import { FileUpload, Uploader, UploadEvent, UploadItem } from '@shared/ui/files/file-upload';
import { FileItem } from '@shared/ui/files/file.model';
import { concat, concatMap, delay, map, of, throwError, timer, take } from 'rxjs';

const PDF = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 400 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length 48>>stream
BT /F1 24 Tf 60 100 Td (Ewan sample PDF) Tj ET
endstream endobj
5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
trailer<</Root 1 0 R>>`;

@Component({
  selector: 'app-files-section',
  imports: [AttachmentList, Card, FileUpload],
  template: `
    <app-card heading="Upload (simulated server)">
      <app-file-upload label="Attachments" [uploader]="uploader" [(value)]="uploads" />
    </app-card>
    <app-card heading="Attachments and preview">
      <app-attachment-list removable [files]="files()" (removed)="remove($event)" />
    </app-card>
  `,
  styleUrl: './section.scss',
})
export class FilesSection {
  protected readonly uploads = signal<readonly UploadItem[]>([]);
  protected readonly files = signal<readonly FileItem[]>([
    {
      id: 'image',
      name: 'about-ewan.jpg',
      size: 229544,
      load: () =>
        of(null).pipe(
          concatMap(() => fetch('assets/images/about_ewan.jpg').then((reply) => reply.blob())),
        ),
    },
    { id: 'pdf', name: 'عرض سعر.pdf', load: () => of(new Blob([PDF])).pipe(delay(500)) },
    {
      id: 'text',
      name: 'notes.txt',
      load: () => of(new Blob(['ملاحظات المورد\nLine two'])),
    },
    { id: 'sheet', name: 'prices.xlsx', size: 18_400, load: () => of(new Blob(['x'])) },
    {
      id: 'broken',
      name: 'missing.png',
      load: () => timer(400).pipe(concatMap(() => throwError(() => new Error('404')))),
    },
  ]);

  protected readonly uploader: Uploader = (file) =>
    concat(
      timer(0, 120).pipe(
        take(10),
        map((step): UploadEvent => ({ kind: 'progress', percent: step * 10 })),
      ),
      of<UploadEvent>({ kind: 'done', fileId: file.name }),
    );

  protected remove(file: FileItem): void {
    this.files.update((files) => files.filter((entry) => entry.id !== file.id));
  }
}
