import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { form, FormField, required } from '@angular/forms/signals';
import { provideTesting } from '../../../../testing/provide-testing';
import { MultiSelect } from './multi-select/multi-select';
import { NumberInput } from './number-input/number-input';
import { Option } from './option';
import { OtpInput } from './otp-input/otp-input';
import { Select } from './select/select';

@Component({
  imports: [FormField, MultiSelect, NumberInput, OtpInput, Select],
  template: `
    <app-number-input label="Quantity" [decimals]="2" [formField]="form.quantity" />
    <app-otp-input label="Code" [formField]="form.code" />
    <app-select label="City" [options]="options" [formField]="form.city" />
    <app-multi-select label="Cities" [options]="options" [formField]="form.cities" />
  `,
})
class Host {
  readonly options: readonly Option<string>[] = [
    'أبها',
    'الإحساء',
    'جدة',
    'حائل',
    'الرياض',
    'الدمام',
    'الخبر',
    'تبوك',
    'نجران',
  ].map((label) => ({ value: label, label }));
  readonly model = signal({
    quantity: null as number | null,
    code: '',
    city: null as string | null,
    cities: [] as readonly string[],
  });
  readonly form = form(this.model, (path) => {
    required(path.quantity);
  });
}

describe('Form components', () => {
  let fixture: ComponentFixture<Host>;
  const query = <T extends Element>(selector: string) =>
    (fixture.nativeElement as HTMLElement).querySelector<T>(selector)!;
  const type = async (input: HTMLInputElement, value: string) => {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: provideTesting() });
    fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
  });

  describe('number input', () => {
    it.each([
      ['١٢٫٥', '12.5', 12.5],
      ['12.', '12.', 12],
      ['1.239', '1.23', 1.23],
      ['1a2', '12', 12],
      ['abc', '', null],
    ])('reads %s', async (typed, shown, value) => {
      const input = query<HTMLInputElement>('app-number-input input');
      await type(input, typed);
      expect(input.value).toBe(shown);
      expect(fixture.componentInstance.model().quantity).toBe(value);
    });

    it('shows the error only after the field was left', async () => {
      const input = query<HTMLInputElement>('app-number-input input');
      expect(query('app-number-input [role=alert]')).toBeNull();
      input.dispatchEvent(new Event('blur'));
      await fixture.whenStable();
      expect(query('app-number-input [role=alert]').textContent).toContain('required');
      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(input.getAttribute('aria-describedby')).toBe(`${input.id}-error`);
    });

    it('is connected to its label', () => {
      const input = query<HTMLInputElement>('app-number-input input');
      expect(query<HTMLLabelElement>('app-number-input label').htmlFor).toBe(input.id);
    });
  });

  it('spreads a pasted code over the boxes', async () => {
    const boxes = fixture.nativeElement.querySelectorAll('app-otp-input input');
    await type(boxes[0], '١٢٣٤');
    expect(fixture.componentInstance.model().code).toBe('1234');
    expect([...boxes].map((box: HTMLInputElement) => box.value)).toEqual(['1', '2', '3', '4']);
  });

  it('keeps the position of an empty box', async () => {
    const boxes = fixture.nativeElement.querySelectorAll('app-otp-input input');
    await type(boxes[0], '1234');
    await type(boxes[1], '');
    expect(fixture.componentInstance.model().code).toBe('1 34');
  });

  describe('select', () => {
    const panel = () => document.querySelector<HTMLElement>('.cdk-overlay-container .panel')!;
    const open = async () => {
      query<HTMLButtonElement>('app-select [role=combobox]').click();
      await fixture.whenStable();
    };
    const press = async (key: string) => {
      panel()
        .querySelector('input')!
        .dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      await fixture.whenStable();
    };

    it('finds Arabic text without hamza or diacritics', async () => {
      await open();
      await type(panel().querySelector('input')!, 'الاحساء');
      const found = [...panel().querySelectorAll('[role=option]')];
      expect(found.map((option) => option.textContent?.trim())).toEqual(['الإحساء']);
    });

    it('chooses with the keyboard', async () => {
      await open();
      await press('ArrowDown');
      await press('Enter');
      expect(fixture.componentInstance.model().city).toBe('الإحساء');
      expect(panel()).toBeNull();
    });

    it('closes with Escape without changing the value', async () => {
      await open();
      await press('ArrowDown');
      await press('Escape');
      expect(panel()).toBeNull();
      expect(fixture.componentInstance.model().city).toBeNull();
    });
  });

  describe('multi-select', () => {
    const panel = () => document.querySelector<HTMLElement>('.cdk-overlay-container .panel')!;
    const options = () => [...panel().querySelectorAll<HTMLElement>('[role=option]')];
    const open = async () => {
      query<HTMLButtonElement>('app-multi-select [role=combobox]').click();
      await fixture.whenStable();
    };
    const chips = () =>
      [...query('app-multi-select').querySelectorAll('.chip')].map((chip) =>
        chip.textContent?.trim(),
      );

    it('toggles several options and keeps the list order', async () => {
      await open();
      options()[2].click();
      options()[0].click();
      await fixture.whenStable();
      expect(fixture.componentInstance.model().cities).toEqual(['أبها', 'جدة']);
      options()[0].click();
      await fixture.whenStable();
      expect(fixture.componentInstance.model().cities).toEqual(['جدة']);
    });

    it('selects all the options that match the search', async () => {
      await open();
      await type(panel().querySelector<HTMLInputElement>('.search input')!, 'ال');
      panel().querySelector<HTMLInputElement>('.all')!.click();
      await fixture.whenStable();
      expect(fixture.componentInstance.model().cities).toEqual([
        'الإحساء',
        'الرياض',
        'الدمام',
        'الخبر',
      ]);
    });

    it('shows three chips and counts the rest', async () => {
      fixture.componentInstance.model.update((model) => ({
        ...model,
        cities: ['أبها', 'جدة', 'حائل', 'تبوك', 'نجران'],
      }));
      await fixture.whenStable();
      expect(chips()).toEqual(['أبها', 'جدة', 'حائل', '+2']);
    });
  });
});
