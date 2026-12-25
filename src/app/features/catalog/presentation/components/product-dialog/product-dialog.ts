import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, required, validate } from '@angular/forms/signals';
import { mapHttpError } from '@core/errors/map-http-error';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { TextArea } from '@shared/ui/forms/text-area/text-area';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
import { uniqueId } from '@shared/utils/uuid';
import { firstValueFrom } from 'rxjs';
import { CatalogGateway } from '../../../application/catalog-gateway';
import {
  Category,
  localName,
  Product,
  PRODUCT_TYPE_KEYS,
  PRODUCT_TYPES,
  ProductDetailsInput,
  ProductType,
  ProductTypeKey,
  UnitOfMeasure,
} from '../../../domain/catalog.model';
import { categoryOptions } from '../../category-options';
import { FailureMessage, toFailureMessage } from '../../failure-message';
import { lastResult } from '../../last-result';
import { SimilarProducts } from '../similar-products/similar-products';

export interface ProductDialogData {
  readonly units: readonly UnitOfMeasure[];
  readonly categories: readonly Category[];
  /** The product to edit. Without it the dialog adds a new one. */
  readonly product?: Product;
}

const MAX_ALIASES = 10;
const MAX_ALIAS_LENGTH = 100;

@Component({
  selector: 'app-product-dialog',
  imports: [
    Alert,
    Button,
    DialogShell,
    FormField,
    FormRoot,
    Select,
    SimilarProducts,
    TextArea,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './product-dialog.html',
  styleUrl: '../../styles/form-dialog.scss',
})
export class ProductDialog {
  private readonly data = inject<ProductDialogData>(DIALOG_DATA);
  private readonly gateway = inject(CatalogGateway);
  private readonly language = inject(TranslocoService).activeLang;
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);

  protected readonly product = this.data.product;
  protected readonly formId = uniqueId('product-form');
  protected readonly saving = signal(false);
  protected readonly failure = signal<FailureMessage | null>(null);

  protected readonly unitOptions = computed<Option<string>[]>(() =>
    this.data.units.map((unit) => ({
      value: unit.id,
      label: localName(unit, this.language()),
      description: unit.code,
    })),
  );
  protected readonly categoryOptions = categoryOptions(
    this.data.categories,
    this.product?.categoryId,
  );

  protected readonly typeOptions = lastResult(
    (labels: Readonly<Record<ProductTypeKey, string>>): readonly Option<ProductType>[] =>
      PRODUCT_TYPES.map((type) => ({ value: type, label: labels[PRODUCT_TYPE_KEYS[type]] })),
  );

  protected readonly form = form(
    signal({
      code: this.product?.code ?? '',
      nameAr: this.product?.nameAr ?? '',
      nameEn: this.product?.nameEn ?? '',
      type: (this.product?.type ?? 1) as ProductType | null,
      baseUomId: this.product?.baseUomId ?? null,
      categoryId: this.product?.categoryId ?? null,
      aliases: this.product?.aliases.join('، ') ?? '',
      description: this.product?.description ?? '',
    }),
    (path) => {
      required(path.code);
      maxLength(path.code, 50);
      required(path.nameAr);
      maxLength(path.nameAr, 200);
      required(path.nameEn);
      maxLength(path.nameEn, 200);
      required(path.type);
      required(path.baseUomId);
      maxLength(path.description, 2000);
      validate(path.aliases, ({ value }) => {
        const aliases = splitAliases(value());
        return aliases.length > MAX_ALIASES ||
          aliases.some((alias) => alias.length > MAX_ALIAS_LENGTH)
          ? { kind: 'aliases' }
          : undefined;
      });
    },
    {
      submission: {
        action: async (field) => {
          const value = field().value();
          if (value.type === null || value.baseUomId === null) {
            return undefined;
          }
          const details: ProductDetailsInput = {
            nameAr: value.nameAr.trim(),
            nameEn: value.nameEn.trim(),
            categoryId: value.categoryId,
            description: value.description.trim() || null,
            aliases: splitAliases(value.aliases),
          };
          this.saving.set(true);
          this.failure.set(null);
          try {
            if (this.product) {
              await firstValueFrom(this.gateway.updateProduct(this.product.id, details));
            } else {
              await firstValueFrom(
                this.gateway.createProduct({
                  ...details,
                  code: value.code.trim(),
                  type: value.type,
                  baseUomId: value.baseUomId,
                }),
              );
            }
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
}

/** Accepts both the Arabic and the English comma. */
function splitAliases(text: string): string[] {
  return text
    .split(/[,،]/)
    .map((alias) => alias.trim())
    .filter(Boolean);
}
