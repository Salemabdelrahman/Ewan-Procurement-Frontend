import { firstValueFrom, of } from 'rxjs';
import { unwrapLegacyResult } from './legacy-result';

describe('unwrapLegacyResult', () => {
  it('returns the data of a successful result', async () => {
    const result = of({ IsSuccess: true, Data: 5 }).pipe(unwrapLegacyResult());
    expect(await firstValueFrom(result)).toBe(5);
  });

  it('throws when the server answered 200 with IsSuccess = false', async () => {
    const result = of({ IsSuccess: false, Message: 'مرفوض', Data: null }).pipe(
      unwrapLegacyResult(),
    );
    await expect(firstValueFrom(result)).rejects.toMatchObject({ detail: 'مرفوض' });
  });
});
