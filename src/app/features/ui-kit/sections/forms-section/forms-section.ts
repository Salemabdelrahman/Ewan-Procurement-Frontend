import { JsonPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { email, form, FormField, FormRoot, maxLength, min, required } from '@angular/forms/signals';
import { Button } from '@shared/ui/button/button';
import { IconButton } from '@shared/ui/button/icon-button/icon-button';
import { Card } from '@shared/ui/card/card';
import { Checkbox } from '@shared/ui/forms/checkbox/checkbox';
import { DateInput } from '@shared/ui/forms/date-input/date-input';
import { NumberInput } from '@shared/ui/forms/number-input/number-input';
import { Option } from '@shared/ui/forms/option';
import { OtpInput } from '@shared/ui/forms/otp-input/otp-input';
import { PasswordInput } from '@shared/ui/forms/password-input/password-input';
import { RadioGroup } from '@shared/ui/forms/radio-group/radio-group';
import { Select } from '@shared/ui/forms/select/select';
import { Switch } from '@shared/ui/forms/switch/switch';
import { TextArea } from '@shared/ui/forms/text-area/text-area';
import { TextInput } from '@shared/ui/forms/text-input/text-input';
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
  templateUrl: './forms-section.html',
  styleUrls: ['../styles/section.scss', './forms-section.scss'],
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
