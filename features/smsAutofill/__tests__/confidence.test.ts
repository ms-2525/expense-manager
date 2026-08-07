import {
  SMS_AUTOFILL_MIN_AGREEMENT,
  SMS_AUTOFILL_MIN_SAMPLES_STRONG,
} from '../config';
import { predictFromObservations } from '../domain/confidence';
import type { SmsAutofillSignal } from '../domain/types';

const strongSignal: SmsAutofillSignal = {
  key: 'k:phrase:swiggy',
  kind: 'phrase',
  displayLabel: 'SWIGGY',
};

function nSame(
  count: number,
  labels: {
    categoryId: string | null;
    subcategoryId?: string | null;
    payeeId?: string | null;
  },
) {
  return Array.from({ length: count }, () => ({
    categoryId: labels.categoryId,
    subcategoryId: labels.subcategoryId ?? null,
    payeeId: labels.payeeId ?? null,
  }));
}

function belowThresholdSplit(majorityId: string, minorityId: string) {
  const total = 20;
  const needForPass = Math.ceil(SMS_AUTOFILL_MIN_AGREEMENT * total);
  const majority = Math.max(0, needForPass - 1);
  const minority = total - majority;
  return [
    ...nSame(majority, { categoryId: majorityId }),
    ...nSame(minority, { categoryId: minorityId }),
  ];
}

describe('predictFromObservations', () => {
  it('autofills strong signal at configured min samples with full agreement', () => {
    const result = predictFromObservations(
      strongSignal,
      nSame(SMS_AUTOFILL_MIN_SAMPLES_STRONG, {
        categoryId: 'c1',
        subcategoryId: 's1',
        payeeId: 'p1',
      }),
    );
    expect(result.categoryId).toBe('c1');
    expect(result.subcategoryId).toBe('s1');
    expect(result.payeeId).toBe('p1');
    expect(result.categoryConfidence).toBe(1);
  });

  it('does not fill strong signal with fewer than min samples', () => {
    if (SMS_AUTOFILL_MIN_SAMPLES_STRONG <= 1) return;
    const result = predictFromObservations(
      strongSignal,
      nSame(SMS_AUTOFILL_MIN_SAMPLES_STRONG - 1, {
        categoryId: 'c1',
        subcategoryId: 's1',
        payeeId: 'p1',
      }),
    );
    expect(result.categoryId).toBeNull();
  });

  it('does not fill when agreement is below the configured threshold', () => {
    const result = predictFromObservations(
      strongSignal,
      belowThresholdSplit('c1', 'c2'),
    );
    expect(result.categoryId).toBeNull();
  });

  it('fills category only when subcategory varies', () => {
    const obs = [
      ...nSame(SMS_AUTOFILL_MIN_SAMPLES_STRONG, {
        categoryId: 'c1',
        subcategoryId: 's1',
      }),
      { categoryId: 'c1', subcategoryId: 's2', payeeId: null },
    ];
    const result = predictFromObservations(strongSignal, obs);
    expect(result.categoryId).toBe('c1');
    expect(result.subcategoryId).toBeNull();
  });

  it('respects category/payee enable flags', () => {
    const obs = nSame(SMS_AUTOFILL_MIN_SAMPLES_STRONG, {
      categoryId: 'c1',
      subcategoryId: 's1',
      payeeId: 'p1',
    });
    const catOnly = predictFromObservations(strongSignal, obs, {
      categoryEnabled: true,
      payeeEnabled: false,
    });
    expect(catOnly.categoryId).toBe('c1');
    expect(catOnly.payeeId).toBeNull();

    const payeeOnly = predictFromObservations(strongSignal, obs, {
      categoryEnabled: false,
      payeeEnabled: true,
    });
    expect(payeeOnly.categoryId).toBeNull();
    expect(payeeOnly.payeeId).toBe('p1');
  });

  it('returns empty for none signal', () => {
    const result = predictFromObservations(
      { key: '', kind: 'none', displayLabel: null },
      nSame(SMS_AUTOFILL_MIN_SAMPLES_STRONG, { categoryId: 'c1' }),
    );
    expect(result.categoryId).toBeNull();
    expect(result.signalKey).toBeNull();
  });
});
