import { Option } from '@shared/ui/forms/option';
import { Category, categoryTree } from '../domain/catalog.model';

/**
 * Categories for a select, in tree order and with the full path ("Stationery / Pens").
 * Inactive ones are left out, except `keepId`: the one the product already has.
 */
export function categoryOptions(
  categories: readonly Category[],
  keepId: string | null = null,
): Option<string>[] {
  return categoryTree(categories)
    .filter(({ category }) => category.isActive || category.id === keepId)
    .map(({ category, path }) => ({
      value: category.id,
      label: path,
      description: category.code,
    }));
}
