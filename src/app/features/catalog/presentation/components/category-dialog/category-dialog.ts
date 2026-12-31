import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, required } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { Select } from '@shared/ui/forms/select/select';
import { Switch } from '@shared/ui/forms/switch/switch';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { CatalogGateway } from '../../../application/catalog-gateway';
import { Category, categoryTree } from '../../../domain/catalog.model';
import { categoryOptions } from '../../category-options';
import { FailureMessage, toFailureMessage } from '../../failure-message';

export interface CategoryDialogData {
  readonly categories: readonly Category[];
  /** The category to edit. Without it the dialog adds a new one. */
  readonly category?: Category;
}

@Component({
  selector: 'app-category-dialog',
  imports: [
    Alert,
    Button,
    DialogShell,
    FormField,
    FormRoot,
    Select,
    Switch,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './category-dialog.html',
  styleUrl: '../../styles/form-dialog.scss',
})
export class CategoryDialog {
  private readonly data = inject<CategoryDialogData>(DIALOG_DATA);
  private readonly gateway = inject(CatalogGateway);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);

  protected readonly category = this.data.category;
  protected readonly formId = uniqueId('category-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);
  protected readonly parentOptions = this.possibleParents();

  protected readonly form = form(
    signal({
      code: this.category?.code ?? '',
      name: this.category?.name ?? '',
      parentId: this.category?.parentId ?? null,
      isActive: this.category?.isActive ?? true,
    }),
    (path) => {
      required(path.code);
      maxLength(path.code, 50);
      required(path.name);
      maxLength(path.name, 200);
    },
    {
      submission: {
        action: async (field) => {
          const { code, name, parentId, isActive } = field().value();
          this.saving.set(true);
          this.failure.set(null);
          try {
            await firstValueFrom(
              this.category
                ? this.gateway.updateCategory({
                    ...this.category,
                    name: name.trim(),
                    parentId,
                    isActive,
                  })
                : this.gateway.createCategory({ code: code.trim(), name: name.trim(), parentId }),
            );
            this.ref.close(true);
          } catch (error) {
            this.failure.set(toFailureMessage(mapHttpError(error)));
          } finally {
            this.saving.set(false);
          }
          return undefined;
        },
      },
    },
  );

  /** A category cannot go under itself or under one of its own branches. */
  private possibleParents() {
    const { categories, category } = this.data;
    const options = categoryOptions(categories, category?.parentId);
    if (!category) {
      return options;
    }
    const tree = categoryTree(categories);
    const start = tree.findIndex((node) => node.category.id === category.id);
    const next = tree.findIndex((node, i) => i > start && node.depth <= tree[start].depth);
    const branch = new Set(
      tree.slice(start, next === -1 ? undefined : next).map((node) => node.category.id),
    );
    return options.filter((option) => !branch.has(option.value));
  }
}
