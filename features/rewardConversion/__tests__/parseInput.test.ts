import {
  parseRewardPointValueInput,
  REWARD_POINT_VALUE_PAISE_DEFAULT,
} from '../domain/parseInput';

describe('parseRewardPointValueInput', () => {
  it('blank or whitespace saves the neutral ₹1.00', () => {
    expect(REWARD_POINT_VALUE_PAISE_DEFAULT).toBe(100);
    expect(parseRewardPointValueInput('')).toEqual({ ok: true, paise: 100 });
    expect(parseRewardPointValueInput('   ')).toEqual({ ok: true, paise: 100 });
  });

  it('parses typed decimals into integer paise', () => {
    expect(parseRewardPointValueInput('0.01')).toEqual({ ok: true, paise: 1 });
    expect(parseRewardPointValueInput('0.25')).toEqual({ ok: true, paise: 25 });
    expect(parseRewardPointValueInput('1')).toEqual({ ok: true, paise: 100 });
    expect(parseRewardPointValueInput('1.5')).toEqual({ ok: true, paise: 150 });
    expect(parseRewardPointValueInput('1000')).toEqual({
      ok: true,
      paise: 100000,
    });
  });

  it('rejects typed zero and negatives (blank is the reset path)', () => {
    expect(parseRewardPointValueInput('0').ok).toBe(false);
    expect(parseRewardPointValueInput('0.00').ok).toBe(false);
    expect(parseRewardPointValueInput('-3').ok).toBe(false);
    expect(parseRewardPointValueInput('-0.01').ok).toBe(false);
  });

  it('rejects more than 2 decimals, junk, and values above ₹1,000.00', () => {
    expect(parseRewardPointValueInput('0.125').ok).toBe(false);
    expect(parseRewardPointValueInput('abc').ok).toBe(false);
    expect(parseRewardPointValueInput('1,000').ok).toBe(false);
    expect(parseRewardPointValueInput('1.').ok).toBe(false);
    expect(parseRewardPointValueInput('1000.01').ok).toBe(false);
    expect(parseRewardPointValueInput('1001').ok).toBe(false);
  });
});
