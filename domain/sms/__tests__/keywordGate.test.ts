import {
  bodyContainsKeyword,
  bodyMatchesAnyKeyword,
  classifySmsType,
  findKeywordIndices,
  isSmsWordChar,
} from '../keywordGate';

describe('isSmsWordChar', () => {
  it('keeps underscore inside a word and treats a hyphen as a break', () => {
    expect(isSmsWordChar('_')).toBe(true);
    expect(isSmsWordChar('a')).toBe(true);
    expect(isSmsWordChar('5')).toBe(true);
    expect(isSmsWordChar('-')).toBe(false);
    expect(isSmsWordChar('')).toBe(false);
    expect(isSmsWordChar(undefined)).toBe(false);
  });
});

describe('bodyContainsKeyword', () => {
  it('matches case-insensitively', () => {
    expect(bodyContainsKeyword('INR 100 DEBITED', 'debited')).toBe(true);
    expect(bodyContainsKeyword('Credited to account', 'credited')).toBe(true);
    expect(bodyContainsKeyword('Dr from A/c', 'dr')).toBe(true);
  });

  it('requires whole-word match for single tokens', () => {
    expect(bodyContainsKeyword('INR 100 debited from A/c', 'debit')).toBe(false);
    expect(bodyContainsKeyword('INR 100 debited from A/c', 'debited')).toBe(true);
    expect(bodyContainsKeyword('Your address is verified', 'dr')).toBe(false);
    expect(bodyContainsKeyword('NEFT Cr from ACME', 'cr')).toBe(true);
    expect(bodyContainsKeyword('credit card statement', 'credit')).toBe(true);
    expect(bodyContainsKeyword('discredited amount', 'credited')).toBe(false);
  });

  it('matches multi-word phrases with adjacent words', () => {
    expect(bodyContainsKeyword('You made a payment of INR 500', 'made a payment')).toBe(
      true,
    );
    expect(bodyContainsKeyword('You made a big payment', 'made a payment')).toBe(false);
    expect(bodyContainsKeyword('minimum due is Rs 500', 'minimum due')).toBe(true);
  });

  it('ignores empty or whitespace-only keywords', () => {
    expect(bodyContainsKeyword('debited', '')).toBe(false);
    expect(bodyContainsKeyword('debited', '   ')).toBe(false);
  });
});

describe('bodyMatchesAnyKeyword', () => {
  it('returns true when any keyword matches as whole word', () => {
    expect(bodyMatchesAnyKeyword('OTP sent', ['debited', 'otp'])).toBe(true);
    expect(bodyMatchesAnyKeyword('football game', ['otp', 'debited'])).toBe(false);
  });
});

describe('classifySmsType', () => {
  it('expense wins when both expense and income keywords match', () => {
    expect(
      classifySmsType('INR 200 debited and salary credited', ['debited'], ['credited']),
    ).toEqual({ kind: 'expense' });
  });

  it('returns none when no type keywords match', () => {
    expect(classifySmsType('Hello world', ['debited'], ['credited'])).toEqual({
      kind: 'none',
    });
  });

  it('classifies income on receive/deposit whole words', () => {
    expect(
      classifySmsType('Amount deposited to A/c', [], ['deposited', 'deposit']),
    ).toEqual({ kind: 'income' });
  });
});

describe('findKeywordIndices', () => {
  it('returns all whole-word start indices', () => {
    expect(findKeywordIndices('dr and Dr again', 'dr')).toEqual([0, 7]);
  });
});
