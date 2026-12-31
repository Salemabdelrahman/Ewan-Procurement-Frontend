import { extensionOf } from './file.model';

export interface FileRules {
  readonly extensions: readonly string[];
  readonly maxSizeMb: number;
}

export type FileProblem = 'type' | 'size' | 'empty' | 'content';

/** First bytes of the formats we accept. Catches a renamed executable before it is uploaded. */
const SIGNATURES: Readonly<Record<string, readonly (readonly number[])[]>> = {
  pdf: [[0x25, 0x50, 0x44, 0x46]],
  png: [[0x89, 0x50, 0x4e, 0x47]],
  jpg: [[0xff, 0xd8, 0xff]],
  jpeg: [[0xff, 0xd8, 0xff]],
  gif: [[0x47, 0x49, 0x46, 0x38]],
  webp: [[0x52, 0x49, 0x46, 0x46]],
  docx: [[0x50, 0x4b]],
  xlsx: [[0x50, 0x4b]],
  zip: [[0x50, 0x4b]],
  doc: [[0xd0, 0xcf, 0x11, 0xe0]],
  xls: [[0xd0, 0xcf, 0x11, 0xe0]],
};

/** Helps the user early. The server must validate and scan every file again. */
export async function validateFile(file: File, rules: FileRules): Promise<FileProblem | null> {
  const extension = extensionOf(file.name);
  if (!rules.extensions.includes(extension)) {
    return 'type';
  }
  if (file.size === 0) {
    return 'empty';
  }
  if (file.size > rules.maxSizeMb * 1024 * 1024) {
    return 'size';
  }
  return (await hasExpectedContent(file, extension)) ? null : 'content';
}

async function hasExpectedContent(file: File, extension: string): Promise<boolean> {
  const signatures = SIGNATURES[extension];
  if (!signatures) {
    return true;
  }
  const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  return signatures.some((bytes) => bytes.every((byte, index) => head[index] === byte));
}
