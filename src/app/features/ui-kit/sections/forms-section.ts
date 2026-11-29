import { JsonPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { email, form, FormField, FormRoot, maxLength, min, required } from '@angular/forms/signals';
import { Button } from '@shared/ui/button/button';
import { IconButton } from '@shared/ui/button/icon-button';
import { Card } from '@shared/ui/card/card';
import { Checkbox } from '@shared/ui/forms/checkbox';
import { DateInput } from '@shared/ui/forms/date-input';
import { NumberInput } from '@shared/ui/forms/number-input';
import { Option } from '@shared/ui/forms/option';
import { OtpInput } from '@shared/ui/forms/otp-input';
import { PasswordInput } from '@shared/ui/forms/password-input';
import { RadioGroup } from '@shared/ui/forms/radio-group';
import { Select } from '@shared/ui/forms/select';
import { Switch } from '@shared/ui/forms/switch';
import { TextArea } from '@shared/ui/forms/text-area';
import { TextInput } from '@shared/ui/forms/text-input';
import { ToastService } from '@shared/ui/toast/toast-service';

@Component({
  selector: 'app-forms-section',
  imports: [
    Button,
    Card,
    Checkbox,
    DateInput,
    FormField,
    FormRoot,
    IconButton,
    JsonPipe,
    NumberInput,
    OtpInput,
    PasswordInput,
    RadioGroup,
    Select,
    Switch,
    TextArea,
    TextInput,
  ],
  template: `
    <app-card heading="Buttons">
      <div class="row">
        <button appButton type="button" variant="primary" icon="plus">Primary</button>
        <button appButton type="button">Secondary</button>
        <button appButton type="button" variant="ghost">Ghost</button>
        <button appButton type="button" variant="success" icon="check">Success</button>
        <button appButton type="button" variant="danger" icon="delete">Danger</button>
        <button appButton type="button" variant="primary" loading>Loading</button>
        <button appButton type="button" disabled>Disabled</button>
        <button appButton type="button" size="sm">Small</button>
        <button appButton type="button" size="lg">Large</button>
        <button appIconButton icon="edit" label="Edit"></button>
        <button appIconButton icon="delete" label="Delete" danger></button>
      </div>
    </app-card>

    <app-card heading="Signal form">
      <form [formRoot]="form">
        <div class="grid">
          <app-text-input label="Text" hint="Helper text" [formField]="form.text" />
          <app-text-input label="Email" type="email" icon="user" ltr [formField]="form.email" />
          <app-password-input label="Password" [formField]="form.password" />
          <app-number-input label="Quantity" suffix="PCS" [formField]="form.quantity" />
          <app-date-input label="Date" [formField]="form.date" />
          <app-select
            label="Select (search)"
            clearable
            [options]="cities"
            [formField]="form.city"
          />
          <app-select label="Select (short)" [options]="priorities" [formField]="form.priority" />
          <app-radio-group label="Radio group" [options]="priorities" [formField]="form.priority" />
          <app-text-area label="Text area" [formField]="form.notes" />
          <app-otp-input label="OTP" [formField]="form.otp" />
          <div class="row">
            <app-checkbox label="Checkbox" [formField]="form.agree" />
            <app-switch label="Switch" [formField]="form.active" />
          </div>
        </div>
        <div class="row actions">
          <button appButton type="submit" variant="primary">Submit</button>
        </div>
      </form>
      <pre dir="ltr">{{ form().value() | json }}</pre>
    </app-card>
  `,
  styleUrl: './section.scss',
  styles: `
    .actions {
      margin-block: var(--space-4);
    }

    pre {
      margin: 0;
      overflow: auto;
      font-size: var(--text-xs);
    }
  `,
})
export class FormsSection {
  private readonly toasts = inject(ToastService);

  protected readonly priorities: readonly Option<string>[] = [
    { value: 'low', label: 'عادي / Normal' },
    { value: 'high', label: 'عاجل / Urgent' },
  ];
  protected readonly cities: readonly Option<string>[] = [
    'الرياض',
    'جدة',
    'مكة المكرمة',
    'المدينة المنورة',
    'الدمام',
    'الخبر',
    'الأحساء',
    'تبوك',
    'أبها',
    'حائل',
  ].map((label) => ({ value: label, label, disabled: label === 'تبوك' }));

  protected readonly form = form(
    signal({
      text: '',
      email: '',
      password: '',
      quantity: null as number | null,
      date: '',
      city: null as string | null,
      priority: 'low' as string | null,
      notes: '',
      otp: '',
      agree: false,
      active: true,
    }),
    (path) => {
      required(path.text);
      email(path.email);
      required(path.quantity);
      min(path.quantity, 1);
      required(path.city);
      maxLength(path.notes, 200);
    },
    {
      submission: {
        action: async () => {
          this.toasts.success('common.save');
          return undefined;
        },
      },
    },
  );
}
