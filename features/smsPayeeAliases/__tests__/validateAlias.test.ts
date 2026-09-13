import {
  ALIAS_COMMA_ERROR,
  ALIAS_EMPTY_ERROR,
  ALIAS_MAX_ERROR,
  ALIAS_MIN_ERROR,
  phraseConflictMessage,
  validateAlias,
} from '../domain/validateAlias';

describe('validateAlias', () => {
  it('keeps inner spaces and trims ends', () => {
    expect(validateAlias('  AMAZON PAY  ')).toEqual({
      ok: true,
      value: 'AMAZON PAY',
    });
  });

  it('allows A B (3 characters including the inner space)', () => {
    expect(validateAlias('A B')).toEqual({ ok: true, value: 'A B' });
  });

  it('rejects shorter than 3 after trim', () => {
    expect(validateAlias('IN')).toEqual({ ok: false, error: ALIAS_MIN_ERROR });
    expect(validateAlias(' AB ')).toEqual({ ok: false, error: ALIAS_MIN_ERROR });
    expect(validateAlias('   ')).toEqual({ ok: false, error: ALIAS_EMPTY_ERROR });
  });

  it('rejects a comma', () => {
    expect(validateAlias('AMAZON, PAY')).toEqual({
      ok: false,
      error: ALIAS_COMMA_ERROR,
    });
  });

  it('rejects over the name cap', () => {
    expect(validateAlias('x'.repeat(81))).toEqual({
      ok: false,
      error: ALIAS_MAX_ERROR,
    });
  });
});

describe('phraseConflictMessage', () => {
  it('uses the trimmed phrase', () => {
    expect(phraseConflictMessage('  APL  ')).toBe(
      '“APL” is already used as a payee name or alias.',
    );
  });
});
