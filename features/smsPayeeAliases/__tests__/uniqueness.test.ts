import {
  duplicateInList,
  findPhraseConflict,
  poolFromPayeeRows,
  skipOwnAliases,
  skipOwnName,
} from '../domain/uniqueness';

const pool = poolFromPayeeRows([
  { id: 'amz', name: 'Amazon', aliases: ['APL', 'AMAZON PAY'] },
  { id: 'hdfc', name: 'HDFC', aliases: [] },
]);

describe('findPhraseConflict', () => {
  it('is case-insensitive and trims ends, keeps inner spaces', () => {
    expect(findPhraseConflict(' apl ', pool)?.payeeId).toBe('amz');
    expect(findPhraseConflict('amazon', pool)?.kind).toBe('name');
    expect(findPhraseConflict('Amazon  Pay', pool)).toBeNull();
    expect(findPhraseConflict('AMAZON PAY', pool)?.kind).toBe('alias');
  });

  it('rename skip own name still hits own alias', () => {
    expect(
      findPhraseConflict('APL', pool, skipOwnName('amz'))?.kind,
    ).toBe('alias');
    expect(findPhraseConflict('Amazon', pool, skipOwnName('amz'))).toBeNull();
  });

  it('replace aliases skip own aliases still hits own name', () => {
    expect(
      findPhraseConflict('Amazon', pool, skipOwnAliases('amz'))?.kind,
    ).toBe('name');
    expect(findPhraseConflict('APL', pool, skipOwnAliases('amz'))).toBeNull();
    expect(findPhraseConflict('HDFC', pool, skipOwnAliases('amz'))?.payeeId).toBe(
      'hdfc',
    );
  });
});

describe('duplicateInList', () => {
  it('detects a second APL ignoring case and end spaces', () => {
    expect(duplicateInList(' apl ', ['APL', 'AMZN'])).toBe(true);
    expect(duplicateInList('AMZN', ['APL'])).toBe(false);
  });
});
