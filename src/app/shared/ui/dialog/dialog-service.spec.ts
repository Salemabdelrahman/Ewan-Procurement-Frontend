import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { provideTesting } from '../../../../testing/provide-testing';
import { DialogService } from './dialog-service';

const dialog = () => document.querySelector<HTMLElement>('.cdk-dialog-container');
const button = (label: string) =>
  [...(dialog()?.querySelectorAll('button') ?? [])].find(
    (element) => element.textContent?.trim() === label,
  )!;
const shown = () => vi.waitFor(() => expect(button('Cancel')).toBeTruthy(), { timeout: 4000 });

describe('DialogService', () => {
  let service: DialogService;

  // The dialogs are lazy chunks; load them first so the tests measure behaviour only.
  beforeAll(
    () =>
      Promise.all([
        import('./confirm-dialog/confirm-dialog'),
        import('./reason-dialog/reason-dialog'),
      ]),
    30_000,
  );

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideTesting() });
    service = TestBed.inject(DialogService);
  });

  it('resolves confirm with the choice and names the dialog', async () => {
    const result = service.confirm({ titleKey: 'ui.unsaved.title', messageKey: 'ui.idle.title' });
    await shown();
    await vi.waitFor(() => {
      const titleId = dialog()?.getAttribute('aria-labelledby');
      expect(document.getElementById(titleId ?? '')?.textContent).toContain('Unsaved changes');
    });
    expect(dialog()?.getAttribute('role')).toBe('alertdialog');
    button('Confirm').click();
    expect(await result).toBe(true);
  });

  it('treats closing as "no"', async () => {
    const result = service.confirm({ titleKey: 'ui.unsaved.title', messageKey: 'ui.idle.title' });
    await shown();
    button('Cancel').click();
    expect(await result).toBe(false);
  });

  it('does not accept an empty or blank reason', async () => {
    const result = service.askReason({ titleKey: 'workflow.dialog.reject' });
    await shown();
    const form = dialog()!.querySelector('form')!;
    const area = dialog()!.querySelector('textarea')!;
    const send = async (value: string) => {
      area.value = value;
      area.dispatchEvent(new Event('input'));
      form.dispatchEvent(new Event('submit', { cancelable: true }));
      await new Promise((resolve) => setTimeout(resolve));
    };
    await send('');
    await send('   ');
    expect(dialog()).not.toBeNull();
    await send('  Wrong price ');
    expect(await result).toBe('Wrong price');
  });

  it('closes its popups once the user moves to another page', async () => {
    const result = service.confirm({ titleKey: 'ui.unsaved.title', messageKey: 'ui.idle.title' });
    await shown();
    await TestBed.inject(Router).navigateByUrl('/elsewhere');
    expect(await result).toBe(false);
    await vi.waitFor(() => expect(dialog()).toBeNull());
  });
});
