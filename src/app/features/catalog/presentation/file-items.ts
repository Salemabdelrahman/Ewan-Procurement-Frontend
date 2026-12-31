import { FileItem } from '@shared/ui/files/file.model';
import { CatalogGateway } from '../application/catalog-gateway';
import { Attachment } from '../domain/catalog.model';

/** Files the shared viewer can open; each one is downloaded only when it is needed. */
export function toFileItems(
  attachments: readonly Attachment[],
  gateway: CatalogGateway,
): FileItem[] {
  return attachments
    .filter((item) => item.ready)
    .map(({ id, name, size }) => ({
      id,
      name,
      size,
      load: () => gateway.attachmentContent(id),
    }));
}
