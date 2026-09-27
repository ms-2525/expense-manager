import { describe, expect, it } from '@jest/globals';

import { availableCreditMinorForLedger } from '../availableCredit';

describe('availableCreditMinorForLedger', () => {
  it('live debt: limit 50,000 + Bal −12,000 = 38,000', () => {
    expect(availableCreditMinorForLedger(5_000_000, -1_200_000)).toBe(
      3_800_000,
    );
  });

  it('overpaid: limit 50,000 + Bal +12,000 = 62,000', () => {
    expect(availableCreditMinorForLedger(5_000_000, 1_200_000)).toBe(
      6_200_000,
    );
  });

  it('fully used: limit 50,000 + Bal −50,000 = 0', () => {
    expect(availableCreditMinorForLedger(5_000_000, -5_000_000)).toBe(0);
  });

  it('over-limit: limit 50,000 + Bal −52,000 = −2,000', () => {
    expect(availableCreditMinorForLedger(5_000_000, -5_200_000)).toBe(
      -200_000,
    );
  });

  it('null limit or null header → null (no second line)', () => {
    expect(availableCreditMinorForLedger(null, -1_200_000)).toBeNull();
    expect(availableCreditMinorForLedger(5_000_000, null)).toBeNull();
    expect(availableCreditMinorForLedger(null, null)).toBeNull();
  });
});
