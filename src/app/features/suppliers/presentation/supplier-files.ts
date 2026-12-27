import { inject, Injectable } from '@angular/core';
import { FilePreviewService } from '@shared/ui/files/file-preview-service';
import { ToastService } from '@shared/ui/toast/toast-service';
import { firstValueFrom } from 'rxjs';
import { SupplierFileOwner, SupplierGateway } from '../application/supplier-gateway';

@Injectable({ providedIn: 'root' })
export class SupplierFiles {
  private readonly gateway = inject(SupplierGateway);
  private readonly preview = inject(FilePreviewService);
  private readonly toast = inject(ToastService);

  async open(owner: SupplierFileOwner, ownerId: string, fileId?: string): Promise<void> {
    try {
      const files = (await firstValueFrom(this.gateway.files(owner, ownerId))).filter(
        (file) => fileId === undefined || file.id === fileId,
      );
      const ready = files.filter((file) => file.ready);
      if (!ready.length) {
        this.toast.info(files.length ? 'suppliers.files.waiting' : 'suppliers.files.none');
        return;
      }
      this.preview.open(
        ready.map(({ id, name, size }) => ({
          id,
          name,
          size,
          load: () => this.gateway.fileContent(id),
        })),
      );
    } catch {
      this.toast.error('suppliers.files.failed');
    }
  }
}
