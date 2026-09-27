import { describe, expect, it } from '@jest/globals';

import { remainingAboveMinimumMinor } from '../minimumBalance';

describe('remainingAboveMinimumMinor', () => {
  it('balance above floor: 5,000 − 2,500 = 2,500, no shortfall', () => {
    expect(remainingAboveMinimumMinor(500_000, 250_000)).toEqual({
      remainingMinor: 250_000,
      shortfallMinor: 0,
    });
  });

  it('balance below floor: 1,000 vs 2,500 → 0 left, 1,500 short', () => {
    expect(remainingAboveMinimumMinor(100_000, 250_000)).toEqual({
      remainingMinor: 0,
      shortfallMinor: 150_000,
    });
  });

  it('balance exactly at floor → 0 left, no shortfall', () => {
    expect(remainingAboveMinimumMinor(250_000, 250_000)).toEqual({
      remainingMinor: 0,
      shortfallMinor: 0,
    });
  });

  it('overdrawn balance stays floored, shortfall covers the floor', () => {
    expect(remainingAboveMinimumMinor(-50_000, 250_000)).toEqual({
      remainingMinor: 0,
      shortfallMinor: 300_000,
    });
  });
});
