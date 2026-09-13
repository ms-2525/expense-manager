import {
  ALIAS_COMMA_ERROR,
  ALIAS_EMPTY_ERROR,
  ALIAS_MIN_ERROR,
  phraseConflictMessage,
} from '../domain/validateAlias';
import { validateNewAlias } from '../domain/validateNewAlias';
import type { PhrasePoolEntry } from '../domain/types';

const pool: PhrasePoolEntry[] = [
  { payeeId: 'p1', kind: 'name', text: 'Amazon Pay' },
  { payeeId: 'p1', kind: 'alias', text: 'APL' },
  { payeeId: 'p2', kind: 'name', text: 'HDFC' },
];

const ctx = {
  aliases: ['APL'],
  payeeName: 'Amazon Pay',
  payeeId: 'p1',
  pool,
};

describe('validateNewAlias', () => {
  it('accepts a fresh phrase and trims ends', () => {
    expect(validateNewAlias('  APAY  ', ctx)).toEqual({
      ok: true,
      value: 'APAY',
    });
  });

  it('rejects blank with the empty error', () => {
    expect(validateNewAlias('   ', ctx)).toEqual({
      ok: false,
      error: ALIAS_EMPTY_ERROR,
    });
  });

  it('rejects short and comma phrases with shape errors', () => {
    expect(validateNewAlias('AB', ctx)).toEqual({
      ok: false,
      error: ALIAS_MIN_ERROR,
    });
    expect(validateNewAlias('A,B', ctx)).toEqual({
      ok: false,
      error: ALIAS_COMMA_ERROR,
    });
  });

  it('rejects a duplicate already on this payee (case-insensitive)', () => {
    expect(validateNewAlias('apl', ctx)).toEqual({
      ok: false,
      error: phraseConflictMessage('apl'),
    });
  });

  it('rejects another payee name in the pool', () => {
    expect(validateNewAlias('hdfc', ctx)).toEqual({
      ok: false,
      error: phraseConflictMessage('hdfc'),
    });
  });

  it('skips this payee own pool rows but still counts its own name', () => {
    // Own alias APL lives in the pool too — re-adding after a remove is
    // allowed (the editor list replaces it whole).
    expect(validateNewAlias('APL', { ...ctx, aliases: [] })).toEqual({
      ok: true,
      value: 'APL',
    });
    // Own name still conflicts.
    expect(validateNewAlias('amazon pay', ctx)).toEqual({
      ok: false,
      error: phraseConflictMessage('amazon pay'),
    });
  });

  it('checks a fresh payee (null id) against the whole pool', () => {
    expect(
      validateNewAlias('APL', { ...ctx, payeeId: null, aliases: [] }),
    ).toEqual({ ok: false, error: phraseConflictMessage('APL') });
  });
});
