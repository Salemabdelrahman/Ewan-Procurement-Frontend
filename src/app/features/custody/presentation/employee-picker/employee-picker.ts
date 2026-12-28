import { Component, computed, inject, input, model, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { SearchInput } from '@shared/ui/search-input/search-input';
import { CustodyGateway } from '../../application/custody-gateway';

@Component({
  selector: 'app-employee-picker',
  imports: [SearchInput, Select, TranslocoPipe],
  templateUrl: './employee-picker.html',
  styleUrl: './employee-picker.scss',
})
export class EmployeePicker {
  readonly label = input.required<string>();
  readonly value = model<string | null>(null);

  private readonly gateway = inject(CustodyGateway);
  protected readonly search = signal('');
  protected readonly people = rxResource({
    params: () => this.search(),
    stream: ({ params }) => this.gateway.employees(params),
  });
  private readonly chosen = signal<Option<string> | null>(null);

  protected readonly options = computed<readonly Option<string>[]>(() => {
    const found = this.people.hasValue()
      ? this.people.value().map((item) => ({ value: item.id, label: item.name }))
      : [];
    const chosen = this.chosen();
    return chosen && !found.some((item) => item.value === chosen.value)
      ? [chosen, ...found]
      : found;
  });

  protected choose(id: string | null): void {
    this.chosen.set(this.options().find((item) => item.value === id) ?? null);
    this.value.set(id);
  }
}
