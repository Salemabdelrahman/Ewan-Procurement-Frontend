import { Component, computed, inject, input } from '@angular/core';
import { rxResource, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { debounceTime, of } from 'rxjs';
import { CatalogGateway } from '../../../application/catalog-gateway';
import { localName, SimilarProduct } from '../../../domain/catalog.model';

/** Warns that the name being written looks like a product that already exists. */
@Component({
  selector: 'app-similar-products',
  imports: [Alert, RouterLink, TranslocoPipe],
  templateUrl: './similar-products.html',
  styles: `
    ul {
      margin: var(--space-2) 0 0;
      padding-inline-start: var(--space-5);
    }
  `,
})
export class SimilarProducts {
  readonly name = input.required<string>();
  /** The product being edited is not similar to itself. */
  readonly excludedId = input<string | null>(null);

  private readonly gateway = inject(CatalogGateway);
  private readonly language = inject(TranslocoService).activeLang;

  private readonly typed = computed(() => this.name().trim());
  /** Waits until the user stops typing. */
  private readonly settled = toSignal(toObservable(this.typed).pipe(debounceTime(400)), {
    initialValue: '',
  });
  private readonly similar = rxResource({
    params: () => ({ name: this.settled(), excludedId: this.excludedId() }),
    stream: ({ params }) =>
      params.name.length < 3
        ? of<readonly SimilarProduct[]>([])
        : this.gateway.similarProducts(params.name, params.excludedId),
  });
  protected readonly items = computed(() => (this.similar.hasValue() ? this.similar.value() : []));

  protected label(product: SimilarProduct): string {
    return localName(product, this.language());
  }
}
