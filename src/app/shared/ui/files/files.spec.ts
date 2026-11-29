import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { provideTesting } from '../../../../testing/provide-testing';
import { FilePreviewService } from './file-preview-service';
import { validateFile } from './file-validation';
import { extensionOf, FileItem, fileKind, formatBytes, previewType } from './file.model';

const RULES = { extensions: ['pdf', 'png'], maxSizeMb: 1 };
const PDF_HEAD = [0x25, 0x50, 0x44, 0x46];

describe('file helpers', () => {
  it('reads the extension', () => {
    expect(extensionOf('a.b.PDF')).toBe('pdf');
    expect(extensionOf('noextension')).toBe('');
  });

  it.each(['page.html', 'logo.svg', 'x.xhtml', 'run.exe'])('never previews %s', (name) => {
    expect(fileKind(name)).toBe('other');
    expect(previewType(name)).toBe('text/plain');
  });

  it('formats sizes', () => {
    expect([0, 900, 1536, 5 * 1024 * 1024].map(formatBytes)).toEqual([
      '0 B',
      '900 B',
      '1.5 KB',
      '5.0 MB',
    ]);
  });

  it.each([
    ['ok.pdf', new Uint8Array(PDF_HEAD), null],
    ['bad.exe', new Uint8Array([1]), 'type'],
    ['empty.pdf', new Uint8Array(0), 'empty'],
    ['renamed.pdf', new Uint8Array([0x4d, 0x5a, 0x90, 0]), 'content'],
    ['large.pdf', new Uint8Array(1024 * 1024 + 1), 'size'],
  ])('validates %s', async (name, bytes, expected) => {
    expect(await validateFile(new File([bytes], name), RULES)).toBe(expected);
  });
});

describe('file preview', () => {
  const dialog = () => document.querySelector<HTMLElement>('.cdk-dialog-container');
  const open = (...files: FileItem[]) => TestBed.inject(FilePreviewService).open(files);
  const revoke = vi.fn();

  beforeEach(() => {
    revoke.mockClear();
    URL.createObjectURL = vi.fn(() => 'blob:test');
    URL.revokeObjectURL = revoke;
    TestBed.configureTestingModule({ providers: provideTesting() });
  });

  it('shows an image and releases its URL when closed', async () => {
    open({ id: '1', name: 'a.png', load: () => of(new Blob(['x'])) });
    await vi.waitFor(() =>
      expect(dialog()?.querySelector('img')?.getAttribute('src')).toBe('blob:test'),
    );
    dialog()!.querySelector<HTMLButtonElement>('[aria-label=Close]')!.click();
    await vi.waitFor(() => expect(revoke).toHaveBeenCalledWith('blob:test'));
  });

  it('forces the PDF type whatever the server sent', async () => {
    open({
      id: '1',
      name: 'a.pdf',
      load: () => of(new Blob(['<script>'], { type: 'text/html' })),
    });
    await vi.waitFor(() => expect(dialog()?.querySelector('iframe')).toBeTruthy());
    const blob = vi.mocked(URL.createObjectURL).mock.calls[0][0] as Blob;
    expect(blob.type).toBe('application/pdf');
  });

  it('offers a download for an unsupported type and a retry after a failure', async () => {
    open(
      { id: '1', name: 'a.html', load: () => of(new Blob(['x'])) },
      { id: '2', name: 'b.png', load: () => throwError(() => new Error('404')) },
    );
    await vi.waitFor(() => expect(dialog()?.textContent).toContain('cannot be previewed'));
    expect(dialog()?.querySelector('iframe, img')).toBeNull();

    dialog()!.querySelector<HTMLButtonElement>('[aria-label="Next file"]')!.click();
    await vi.waitFor(() => expect(dialog()?.textContent).toContain('could not be loaded'));
  });
});
