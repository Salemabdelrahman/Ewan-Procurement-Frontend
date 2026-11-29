import { Observable } from 'rxjs';
import { IconName } from '../icon/icon-registry';

/** A file that can be previewed or downloaded, whether it is local or on the server. */
export interface FileItem {
  readonly id: string;
  readonly name: string;
  readonly size?: number;
  readonly mimeType?: string;
  /** Loaded only when the user opens the file. */
  readonly load: () => Observable<Blob>;
}

export type FileKind = 'image' | 'pdf' | 'text' | 'other';

// SVG and HTML are left out on purpose: they can contain scripts, so they are download-only.
const IMAGE_TYPES: Readonly<Record<string, string>> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  bmp: 'image/bmp',
};
const TEXT_EXTENSIONS = new Set(['txt', 'csv', 'log', 'json', 'xml']);

export function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
}

/** Decided by the extension: servers often answer `application/octet-stream` for everything. */
export function fileKind(name: string): FileKind {
  const extension = extensionOf(name);
  if (extension in IMAGE_TYPES) {
    return 'image';
  }
  if (extension === 'pdf') {
    return 'pdf';
  }
  return TEXT_EXTENSIONS.has(extension) ? 'text' : 'other';
}

/** Content type used for the preview. Never taken from the server, so a file cannot pose as HTML. */
export function previewType(name: string): string {
  const extension = extensionOf(name);
  return IMAGE_TYPES[extension] ?? (extension === 'pdf' ? 'application/pdf' : 'text/plain');
}

export function fileIcon(name: string): IconName {
  switch (fileKind(name)) {
    case 'image':
      return 'image';
    case 'pdf':
    case 'text':
      return 'file-text';
    default:
      return /^(xlsx?|csv)$/.test(extensionOf(name)) ? 'file-sheet' : 'file';
  }
}

export function formatBytes(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB'];
  const power = bytes > 0 ? Math.min(Math.floor(Math.log2(bytes) / 10), units.length - 1) : 0;
  const value = bytes / 1024 ** power;
  return `${power === 0 ? value : value.toFixed(1)} ${units[power]}`;
}

export function saveBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // The browser needs the URL until the download has started.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
