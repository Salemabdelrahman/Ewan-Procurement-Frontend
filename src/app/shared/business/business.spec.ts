import ar from '../../../../public/i18n/ar.json';
import { STATUS_TONE } from './document-status/document-status';
import { groupByFour, maskValue } from './masked-value/mask-value';
import { outstandingQuantity } from './quantity-breakdown/quantity-breakdown.model';

describe('shared business rules', () => {
  it('has a translation for every document status', () => {
    expect(Object.keys(ar.status).sort()).toEqual(Object.keys(STATUS_TONE).sort());
  });

  it('counts only issued and cancelled quantity as settled', () => {
    const line = {
      requested: 10,
      reserved: 0,
      issued: 4,
      purchaseDemand: 6,
      onOrder: 6,
      received: 0,
      cancelled: 0,
    };
    expect(outstandingQuantity(line)).toBe(6);
    expect(outstandingQuantity({ ...line, cancelled: 6 })).toBe(0);
  });

  it('masks everything except the last four characters', () => {
    expect(maskValue('SA03 8000 0000 6080 1016 7519')).toBe('•'.repeat(20) + '7519');
    expect(maskValue('123')).toBe('•••');
    expect(groupByFour('SA0380000000')).toBe('SA03 8000 0000');
  });
});
