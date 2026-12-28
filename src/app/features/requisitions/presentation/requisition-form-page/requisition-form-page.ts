import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  applyEach,
  form,
  FormField,
  maxLength,
  min,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Alert } from '@shared/ui/alert/alert';
import { Button } from '@shared/ui/button/button';
import { Card } from '@shared/ui/card/card';
import { DialogService } from '@shared/ui/dialog/dialog-service';
import { DateInput } from '@shared/ui/forms/date-input/date-input';
import { NumberInput } from '@shared/ui/forms/number-input/number-input';
import { Option } from '@shared/ui/forms/option';
import { Select } from '@shared/ui/forms/select/select';
import { TextArea } from '@shared/ui/forms/text-area/text-area';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Skeleton } from '@shared/ui/skeleton/skeleton';
import { ErrorState } from '@shared/ui/state/error-state/error-state';
import { ToastService } from '@shared/ui/toast/toast-service';
import { lastResult } from '@shared/utils/last-result';
import { firstValueFrom, map } from 'rxjs';
import { RequisitionGateway } from '../../application/requisition-gateway';
import {
  PRIORITIES,
  PriorityId,
  RequisitionDetails,
  RequisitionInput,
  RequisitionPerson,
  RequisitionProduct,
  SavedRequisition,
} from '../../domain/requisition.model';
import { notifyFailure } from '../notify-failure';
import { PickerDialog } from '../picker-dialog/picker-dialog';

interface LineModel {
  productId: string;
  uomId: string;
  name: string;
  code: string;
  unit: string;
  available: number;
  availableIn: string | null;
  quantity: number | null;
  price: number | null;
  specifications: string;
  deliveryOn: string;
}

interface FormModel {
  warehouseId: string | null;
  departmentId: string | null;
  priority: PriorityId | null;
  purpose: string;
  lines: LineModel[];
}

const EMPTY: FormModel = {
  warehouseId: null,
  departmentId: null,
  priority: 1,
  purpose: '',
  lines: [],
};

@Component({
  selector: 'app-requisition-form-page',
  imports: [
    Alert,
    Button,
    Card,
    DateInput,
    ErrorState,
    FormField,
    NumberInput,
    PageHeader,
    RouterLink,
    Select,
    Skeleton,
    TextArea,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './requisition-form-page.html',
  styleUrl: './requisition-form-page.scss',
})
export class RequisitionFormPage {
  readonly id = input<string>();

  private readonly gateway = inject(RequisitionGateway);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly lookups = rxResource({ stream: () => this.gateway.lookups() });
  protected readonly existing = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.gateway.get(params),
  });
  protected readonly beneficiary = signal<RequisitionPerson | null>(null);
  protected readonly saving = signal(false);
  protected readonly attempted = signal(false);
  private readonly model = signal<FormModel>(EMPTY);
  private revision = 0;
  private filled = false;

  protected readonly form = form(this.model, (path) => {
    required(path.warehouseId);
    required(path.departmentId);
    required(path.priority);
    required(path.purpose);
    maxLength(path.purpose, 1000);
    applyEach(path.lines, (line) => {
      required(line.quantity);
      validate(line.quantity, ({ value }) => {
        const quantity = value();
        return quantity !== null && quantity <= 0 ? { kind: 'required' } : undefined;
      });
      min(line.price, 0);
      maxLength(line.specifications, 1000);
    });
  });

  protected readonly warehouseOptions = computed((): readonly Option<string>[] =>
    this.lookups.hasValue()
      ? this.lookups.value().warehouses.map((item) => ({ value: item.id, label: item.name }))
      : [],
  );
  protected readonly departmentOptions = computed((): readonly Option<string>[] =>
    this.lookups.hasValue()
      ? this.lookups.value().departments.map((item) => ({ value: item.id, label: item.name }))
      : [],
  );
  protected readonly priorityOptions = lastResult(
    (labels: string): readonly Option<PriorityId>[] => {
      const names = labels.split('|');
      return PRIORITIES.map((value, index) => ({ value, label: names[index] }));
    },
  );
  protected readonly total = computed(() =>
    this.model().lines.reduce((sum, line) => sum + (line.quantity ?? 0) * (line.price ?? 0), 0),
  );
  protected readonly locked = computed(
    () => this.existing.hasValue() && !this.existing.value().canEdit,
  );

  constructor() {
    effect(() => {
      if (!this.lookups.hasValue() || (this.id() && !this.existing.hasValue())) {
        return;
      }
      untracked(() => this.fill());
    });
  }

  protected async addProduct(): Promise<void> {
    const warehouseId = this.model().warehouseId;
    let found: readonly RequisitionProduct[] = [];
    const ref = this.dialogs.open<string>(PickerDialog, {
      data: {
        titleKey: 'requisition.form.addProduct',
        searchKey: 'requisition.picker.product',
        load: (term: string) =>
          this.gateway.products(warehouseId, term).pipe(
            map((products) => {
              found = products;
              return products.map((product) => ({
                id: product.id,
                title: product.name,
                detail: `${product.code} — ${product.available} ${product.uomName}`,
                disabled: this.model().lines.some((line) => line.productId === product.id),
              }));
            }),
          ),
      },
    });
    const id = await firstValueFrom(ref.closed);
    const product = found.find((item) => item.id === id);
    if (!product) {
      return;
    }
    this.model.update((value) => ({
      ...value,
      lines: [
        ...value.lines,
        {
          productId: product.id,
          uomId: product.uomId,
          name: product.name,
          code: product.code,
          unit: product.uomName,
          available: product.available,
          availableIn: warehouseId,
          quantity: null,
          price: null,
          specifications: '',
          deliveryOn: '',
        },
      ],
    }));
  }

  protected removeLine(index: number): void {
    this.model.update((value) => ({
      ...value,
      lines: value.lines.filter((_, position) => position !== index),
    }));
  }

  protected async chooseBeneficiary(): Promise<void> {
    let found: readonly RequisitionPerson[] = [];
    const ref = this.dialogs.open<string>(PickerDialog, {
      data: {
        titleKey: 'requisition.form.chooseBeneficiary',
        searchKey: 'requisition.picker.person',
        load: (term: string) =>
          this.gateway.beneficiaries(term).pipe(
            map((people) => {
              found = people;
              return people.map((person) => ({
                id: person.id,
                title: person.name,
                detail: person.userName,
              }));
            }),
          ),
      },
    });
    const id = await firstValueFrom(ref.closed);
    const person = found.find((item) => item.id === id);
    if (person) {
      this.beneficiary.set(person);
    }
  }

  protected async save(send: boolean): Promise<void> {
    this.attempted.set(true);
    await submit(this.form, async () => {
      const beneficiary = this.beneficiary();
      if (!beneficiary || this.model().lines.length === 0 || this.saving()) {
        return;
      }
      this.saving.set(true);
      try {
        await this.persist(this.toInput(beneficiary.id), send);
      } finally {
        this.saving.set(false);
      }
    });
  }

  private async persist(input: RequisitionInput, send: boolean): Promise<void> {
    let saved: SavedRequisition;
    try {
      const id = this.id();
      saved = await firstValueFrom(
        id ? this.gateway.update(id, this.revision, input) : this.gateway.create(input),
      );
    } catch (error) {
      notifyFailure(this.toast, error);
      return;
    }
    if (send) {
      try {
        await firstValueFrom(this.gateway.submit(saved.id, saved.revision));
        this.toast.success('requisition.toast.submitted');
      } catch (error) {
        notifyFailure(this.toast, error);
      }
    } else {
      this.toast.success('requisition.toast.saved');
    }
    await this.router.navigate(['/requisitions', saved.id]);
  }

  private fill(): void {
    if (this.filled) {
      return;
    }
    const lookups = this.lookups.value();
    if (!lookups) {
      return;
    }
    this.filled = true;
    const details = this.id() ? this.existing.value() : undefined;
    if (details) {
      this.fillFrom(details);
      return;
    }
    this.beneficiary.set(lookups.currentUser);
    this.model.set({
      ...EMPTY,
      warehouseId: lookups.warehouses.length === 1 ? lookups.warehouses[0].id : null,
      departmentId: lookups.defaultDepartmentId,
    });
  }

  private fillFrom(details: RequisitionDetails): void {
    this.revision = details.revision;
    this.beneficiary.set({
      id: details.beneficiaryId,
      name: details.beneficiaryName,
      userName: '',
    });
    this.model.set({
      warehouseId: details.warehouseId,
      departmentId: details.departmentId,
      priority: details.priority,
      purpose: details.purpose,
      lines: details.lines.map((line) => ({
        productId: line.productId,
        uomId: line.uomId,
        name: line.productDescription,
        code: line.productCode,
        unit: line.uomName,
        available: line.availableQuantity,
        availableIn: details.warehouseId,
        quantity: line.requestedQuantity,
        price: line.estimatedUnitPrice,
        specifications: line.specifications,
        deliveryOn: line.requestedDeliveryDateUtc?.slice(0, 10) ?? '',
      })),
    });
  }

  private toInput(beneficiaryId: string): RequisitionInput {
    const value = this.model();
    return {
      departmentId: value.departmentId ?? '',
      beneficiaryId,
      warehouseId: value.warehouseId ?? '',
      priority: value.priority ?? 1,
      purpose: value.purpose.trim(),
      lines: value.lines.map((line) => ({
        productId: line.productId,
        uomId: line.uomId,
        quantity: line.quantity ?? 0,
        estimatedUnitPrice: line.price,
        specifications: line.specifications.trim(),
        requestedDeliveryDateUtc: line.deliveryOn ? `${line.deliveryOn}T00:00:00Z` : null,
      })),
    };
  }
}
