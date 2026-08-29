import { buildAccountSelectOptions } from '../buildAccountSelectOptions';
import type { AccountSelectSource } from '../buildAccountSelectOptions';
import { colors, moneyFlow } from '@/ui/theme/tokens';

function account(
  over: Partial<AccountSelectSource> & Pick<AccountSelectSource, 'id' | 'name'>,
): AccountSelectSource {
  return {
    type: null,
    icon: null,
    isCreditCard: false,
    ...over,
  };
}

describe('buildAccountSelectOptions', () => {
  const typeOrder = [{ name: 'Bank' }, { name: 'Cash' }, { name: 'Credit card' }];

  const accounts = [
    account({ id: 'b1', name: 'HDFC', type: 'Bank' }),
    account({ id: 'c1', name: 'Wallet', type: 'Cash' }),
    account({ id: 'b2', name: 'SBI', type: 'Bank' }),
    account({
      id: 'cc1',
      name: 'Amex',
      type: 'Credit card',
      isCreditCard: true,
    }),
  ];

  it('flat list keeps caller order when grouping is off', () => {
    const opts = buildAccountSelectOptions({
      accounts,
      groupByType: false,
      typeOrder,
    });
    expect(opts.map((o) => o.value)).toEqual(['b1', 'c1', 'b2', 'cc1']);
    expect(opts.every((o) => o.sectionHeader == null)).toBe(true);
  });

  it('groups by type order and stamps sectionHeader on every row', () => {
    const opts = buildAccountSelectOptions({
      accounts,
      groupByType: true,
      typeOrder,
    });
    expect(opts.map((o) => ({ v: o.value, h: o.sectionHeader }))).toEqual([
      { v: 'b1', h: 'Bank' },
      { v: 'b2', h: 'Bank' },
      { v: 'c1', h: 'Cash' },
      { v: 'cc1', h: 'Credit card' },
    ]);
    expect(opts.find((o) => o.value === 'cc1')?.isCreditCard).toBe(true);
  });

  it('excludeIds drops accounts and empty type sections', () => {
    const opts = buildAccountSelectOptions({
      accounts,
      groupByType: true,
      typeOrder,
      excludeIds: ['c1', 'b1'],
    });
    expect(opts.map((o) => o.value)).toEqual(['b2', 'cc1']);
    expect(opts.map((o) => o.sectionHeader)).toEqual(['Bank', 'Credit card']);
  });

  it('supports custom getValue (e.g. analysis uses name)', () => {
    const opts = buildAccountSelectOptions({
      accounts: [account({ id: '1', name: 'HDFC', type: 'Bank' })],
      groupByType: false,
      typeOrder,
      getValue: (a) => a.name,
      getLabel: (a) => a.name,
    });
    expect(opts).toEqual([{ value: 'HDFC', label: 'HDFC', isCreditCard: false }]);
  });

  it('greys archived pots with the ledger archived pill colours', () => {
    const opts = buildAccountSelectOptions({
      accounts: [
        account({ id: 'live', name: 'HDFC', type: 'Bank' }),
        account({ id: 'old', name: 'Old bank', type: 'Bank', isArchived: true }),
      ],
      groupByType: false,
      typeOrder,
    });
    expect(opts[0]?.rowAccent).toBeUndefined();
    expect(opts[1]?.rowAccent).toEqual({
      solid: colors.textMuted,
      soft: moneyFlow.transfer.soft,
      border: moneyFlow.transfer.border,
    });
  });
});
