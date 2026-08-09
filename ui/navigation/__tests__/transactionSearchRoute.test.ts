import {
  buildTransactionSearchQuery,
  collectDraftTransactionAccountIds,
  parseSearchRouteAccountIds,
} from '../transactionSearchRoute';

describe('transactionSearchRoute', () => {
  describe('parseSearchRouteAccountIds', () => {
    it('reads single accountId', () => {
      expect(parseSearchRouteAccountIds('a1', undefined)).toEqual(['a1']);
    });

    it('reads comma-separated accountIds', () => {
      expect(parseSearchRouteAccountIds(undefined, 'a1,a2')).toEqual([
        'a1',
        'a2',
      ]);
    });

    it('prefers accountIds over accountId', () => {
      expect(parseSearchRouteAccountIds('legacy', 'a1,a2')).toEqual([
        'a1',
        'a2',
      ]);
    });

    it('dedupes repeated params', () => {
      expect(parseSearchRouteAccountIds(['a1', 'a1'], undefined)).toEqual([
        'a1',
      ]);
    });
  });

  describe('collectDraftTransactionAccountIds', () => {
    it('dedupes transfer legs', () => {
      expect(collectDraftTransactionAccountIds('same', 'same')).toEqual([
        'same',
      ]);
    });

    it('collects both transfer accounts', () => {
      expect(collectDraftTransactionAccountIds('from', 'to')).toEqual([
        'from',
        'to',
      ]);
    });
  });

  describe('buildTransactionSearchQuery', () => {
    it('builds link mode with multiple accounts', () => {
      const qs = buildTransactionSearchQuery({
        mode: 'link',
        excludeTransactionId: 'tx-1',
        accountIds: ['a1', 'a2'],
      });
      expect(qs).toContain('mode=link');
      expect(qs).toContain('excludeId=tx-1');
      expect(qs).toContain('accountIds=a1%2Ca2');
      expect(qs).not.toContain('accountId=a1&');
      expect(qs.startsWith('accountId=') || qs.includes('&accountId=')).toBe(
        false,
      );
    });

    it('uses accountId for a single account', () => {
      const qs = buildTransactionSearchQuery({
        accountIds: ['a1'],
        yearMonth: '2026-01',
      });
      expect(qs).toContain('accountId=a1');
      expect(qs).toContain('yearMonth=2026-01');
      expect(qs).not.toContain('accountIds=');
    });
  });
});
