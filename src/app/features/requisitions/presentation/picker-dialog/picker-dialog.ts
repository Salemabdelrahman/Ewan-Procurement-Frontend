import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { SearchInput } from '@shared/ui/search-input/search-input';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { EmptyState } from '@shared/ui/state/empty-state/empty-state';
import { ErrorState } from '@shared/ui/state/error-state/error-state';
import { Observable } from 'rxjs';

export interface PickerItem {
  readonly id: string;
  readonly title: string;
  readonly detail: string;
  readonly disabled?: boolean;
}

export interface PickerDialogData {
  readonly titleKey: string;
  readonly searchKey: string;
  readonly load: (term: string) => Observable<readonly PickerItem[]>;
}

@Component({
  selector: 'app-picker-dialog',
  imports: [Button, DialogShell, EmptyState, ErrorState, SearchInput, Skeleton, TranslocoPipe],
  templateUrl: './picker-dialog.html',
  styleUrl: './picker-dialog.scss',
})
export class PickerDialog {
  protected readonly data = inject<PickerDialogData>(DIALOG_DATA);
  protected readonly ref = inject<DialogRef<string>>(DialogRef);
  protected readonly term = signal('');
  protected readonly items = rxResource({
    params: () => this.term(),
    stream: ({ params }) => this.data.load(params),
  });
}
