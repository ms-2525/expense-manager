import { bodyHasExactPhrase } from '../domain/match';
import {
  fillFromHits,
  resolvePayeeMatches,
} from '../domain/resolveCandidates';

describe('bodyHasExactPhrase', () => {
  it.each([
    ['spent at APL today', 'APL', true],
    ['spent at apl today', 'APL', true],
    ['  APL  ', 'APL', true],
    ['MAPLO', 'APL', false],
    ['SUPERAPL', 'APL', false],
    ['APLATION', 'APL', false],
    ['amazon@ybl', 'Amazon', true],
    ['Amazon Pay', 'Amazon Pay', true],
    ['AMAZON PAY', 'Amazon Pay', true],
    ['Amazon  Pay', 'Amazon Pay', false],
    ['Amazon Pay', 'Amazon  Pay', false],
    ['paid Amazon Pay Ltd', 'AMAZON PAY LIMITED', false],
    ['AMAZON PAY LIMITED ok', 'AMAZON PAY LIMITED', true],
    ['SUPERAMAZON PAY', 'Amazon Pay', false],
    ['Amazon Payment', 'Amazon Pay', false],
    ['', 'APL', false],
    ['hello', '  ', false],
  ])('%j vs %j → %s', (body, phrase, expected) => {
    expect(bodyHasExactPhrase(body, phrase)).toBe(expected);
  });

  it('trims only the ends of the needle', () => {
    expect(bodyHasExactPhrase('x Amazon Pay y', '  Amazon Pay  ')).toBe(true);
  });
});

describe('resolvePayeeMatches', () => {
  const amazon = {
    id: 'p-amz',
    name: 'Amazon',
    aliases: ['APL', 'AMAZON PAY'],
  };
  const hdfc = {
    id: 'p-hdfc',
    name: 'HDFC',
    aliases: [],
  };
  const amazonPay = {
    id: 'p-ap',
    name: 'Amazon Pay',
    aliases: [],
  };

  it('one payee via alias is a single hit', () => {
    const hits = resolvePayeeMatches('spent Rs 10 at APL', [amazon, hdfc]);
    expect(hits).toEqual([{ payeeId: 'p-amz', name: 'Amazon' }]);
    expect(fillFromHits(hits).kind).toBe('one');
    expect(fillFromHits(hits).payeeId).toBe('p-amz');
  });

  it('several aliases on one payee still count as one hit', () => {
    const hits = resolvePayeeMatches('APL and AMAZON PAY', [amazon]);
    expect(hits).toHaveLength(1);
    expect(fillFromHits(hits).kind).toBe('one');
  });

  it('two payees → many, A–Z by name, payeeId blank', () => {
    const hits = resolvePayeeMatches('paid Amazon via HDFC', [
      hdfc,
      amazon,
    ]);
    expect(hits.map((h) => h.name)).toEqual(['Amazon', 'HDFC']);
    const fill = fillFromHits(hits);
    expect(fill.kind).toBe('many');
    expect(fill.payeeId).toBeNull();
  });

  it('nested names: Amazon Pay hits both Amazon and Amazon Pay', () => {
    const hits = resolvePayeeMatches('spent at Amazon Pay', [
      amazonPay,
      amazon,
    ]);
    expect(hits.map((h) => h.name)).toEqual(['Amazon', 'Amazon Pay']);
    expect(fillFromHits(hits).kind).toBe('many');
  });

  it('no hits', () => {
    const fill = fillFromHits(resolvePayeeMatches('hello bank', [amazon]));
    expect(fill.kind).toBe('none');
    expect(fill.payeeId).toBeNull();
  });
});
