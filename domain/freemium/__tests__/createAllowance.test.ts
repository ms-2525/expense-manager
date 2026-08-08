import { freemiumBlocksCreate } from '../createAllowance';

describe('freemiumBlocksCreate', () => {
  it('never blocks when remaining is unlimited (null)', () => {
    expect(freemiumBlocksCreate(1, null)).toBe(false);
    expect(freemiumBlocksCreate(100, null)).toBe(false);
    expect(freemiumBlocksCreate(0, null)).toBe(false);
  });

  it('blocks when needed exceeds remaining', () => {
    expect(freemiumBlocksCreate(2, 1)).toBe(true);
    expect(freemiumBlocksCreate(1, 0)).toBe(true);
    expect(freemiumBlocksCreate(5, 4)).toBe(true);
  });

  it('allows when needed equals or is under remaining', () => {
    expect(freemiumBlocksCreate(1, 1)).toBe(false);
    expect(freemiumBlocksCreate(0, 0)).toBe(false);
    expect(freemiumBlocksCreate(3, 10)).toBe(false);
  });
});
