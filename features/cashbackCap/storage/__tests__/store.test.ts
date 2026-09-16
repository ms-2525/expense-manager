import { ZodError } from 'zod';

import { formatPercentLabel } from '@/domain/money';
import type { AppDatabase } from '@/storage/local/dbWrite';

import {
  CashbackCapRuleError,
  countCashbackCapRules,
  createCashbackCapRule,
  deleteAllCashbackCapRulesForUser,
  deleteCashbackCapRule,
  listCashbackCapPeriodOverrides,
  listCashbackCapRules,
  listCashbackCapRulesForAccount,
  updateCashbackCapRule,
  upsertCashbackCapPeriodOverride,
} from '../store';

jest.mock('@/storage/local/dbWrite', () => ({
  runDbWrite: async <T>(task: () => Promise<T>) => task(),
  withDbTransaction: async (_db: unknown, task: () => Promise<void>) => {
    await task();
  },
}));

let mockIdSeq = 0;
jest.mock('@/storage/local/ids', () => ({
  newId: () => {
    mockIdSeq += 1;
    return `cap-${mockIdSeq}`;
  },
  nowIso: () => '2026-09-17T00:00:00.000Z',
}));

type Row = Record<string, unknown>;

function createMemoryDb() {
  const rules: Row[] = [];
  const rates: Row[] = [];
  const overrides: Row[] = [];

  function cascadeRuleIds(ids: Set<string>) {
    for (let i = rates.length - 1; i >= 0; i -= 1) {
      if (ids.has(rates[i]!.rule_id as string)) rates.splice(i, 1);
    }
    for (let i = overrides.length - 1; i >= 0; i -= 1) {
      if (ids.has(overrides[i]!.rule_id as string)) overrides.splice(i, 1);
    }
  }

  function sortedRules(list: Row[]): Row[] {
    return [...list].sort((a, b) => {
      const order = Number(a.sort_order) - Number(b.sort_order);
      if (order !== 0) return order;
      return String(a.created_at).localeCompare(String(b.created_at));
    });
  }

  const db = {
    async getAllAsync<T>(sql: string, ...params: unknown[]): Promise<T[]> {
      if (sql.includes('cashback_cap_period_overrides')) {
        const userId = params[0];
        return overrides
          .filter((o) => {
            const rule = rules.find((r) => r.id === o.rule_id);
            return rule?.user_id === userId;
          })
          .map((o) => ({
            rule_id: o.rule_id,
            period_start_iso: o.period_start_iso,
            reversal_override_minor: o.reversal_override_minor,
          })) as T[];
      }
      if (sql.includes('cashback_cap_rule_rates')) {
        const ruleIds = params as string[];
        return rates
          .filter((r) => ruleIds.includes(r.rule_id as string))
          .sort((a, b) => Number(a.percent_bp) - Number(b.percent_bp))
          .map((r) => ({
            rule_id: r.rule_id,
            percent_bp: r.percent_bp,
          })) as T[];
      }
      if (sql.includes('cashback_cap_rules')) {
        const userId = params[0];
        const accountId = sql.includes('AND account_id = ?')
          ? params[1]
          : undefined;
        return sortedRules(
          rules.filter(
            (r) =>
              r.user_id === userId &&
              (accountId == null || r.account_id === accountId),
          ),
        ) as T[];
      }
      throw new Error(`unhandled getAllAsync SQL: ${sql}`);
    },
    async getFirstAsync<T>(
      sql: string,
      ...params: unknown[]
    ): Promise<T | null> {
      if (sql.includes('COUNT(*)')) {
        const userId = params[0];
        return { c: rules.filter((r) => r.user_id === userId).length } as T;
      }
      if (sql.includes('MAX(sort_order)')) {
        const userId = params[0];
        const mine = rules.filter((r) => r.user_id === userId);
        if (mine.length === 0) return { m: null } as T;
        return {
          m: Math.max(...mine.map((r) => Number(r.sort_order))),
        } as T;
      }
      if (sql.includes('cashback_cap_rule_rates')) {
        const userId = params[0];
        const accountId = params[1];
        const excludeRuleId = sql.includes('r.id !=')
          ? params[params.length - 1]
          : undefined;
        const bps = (
          excludeRuleId === undefined ? params.slice(2) : params.slice(2, -1)
        ) as number[];
        for (const rate of rates) {
          const rule = rules.find((r) => r.id === rate.rule_id);
          if (!rule) continue;
          if (rule.user_id !== userId) continue;
          if (rule.account_id !== accountId) continue;
          if (excludeRuleId !== undefined && rule.id === excludeRuleId) continue;
          if (!bps.includes(rate.percent_bp as number)) continue;
          return { percent_bp: rate.percent_bp } as T;
        }
        return null;
      }
      if (sql.includes('cashback_cap_rules')) {
        const [id, userId] = params;
        return (
          (rules.find((r) => r.id === id && r.user_id === userId) as T) ?? null
        );
      }
      throw new Error(`unhandled getFirstAsync SQL: ${sql}`);
    },
    async runAsync(sql: string, ...params: unknown[]) {
      if (sql.startsWith('INSERT INTO cashback_cap_rules')) {
        rules.push({
          id: params[0],
          user_id: params[1],
          account_id: params[2],
          period_kind: params[3],
          cap_minor: params[4],
          sort_order: params[5],
          created_at: params[6],
          updated_at: params[7],
        });
        return;
      }
      if (sql.startsWith('INSERT INTO cashback_cap_rule_rates')) {
        rates.push({
          rule_id: params[0],
          percent_bp: params[1],
        });
        return;
      }
      if (sql.startsWith('INSERT INTO cashback_cap_period_overrides')) {
        const existing = overrides.find(
          (o) => o.rule_id === params[0] && o.period_start_iso === params[1],
        );
        if (existing) {
          existing.reversal_override_minor = params[2];
          existing.updated_at = params[3];
          return;
        }
        overrides.push({
          rule_id: params[0],
          period_start_iso: params[1],
          reversal_override_minor: params[2],
          updated_at: params[3],
        });
        return;
      }
      if (sql.startsWith('UPDATE cashback_cap_rules')) {
        const [accountId, periodKind, capMinor, updatedAt, id, userId] = params;
        const row = rules.find((r) => r.id === id && r.user_id === userId);
        if (!row) return;
        Object.assign(row, {
          account_id: accountId,
          period_kind: periodKind,
          cap_minor: capMinor,
          updated_at: updatedAt,
        });
        return;
      }
      if (sql.startsWith('DELETE FROM cashback_cap_rule_rates')) {
        const [ruleId] = params;
        for (let i = rates.length - 1; i >= 0; i -= 1) {
          if (rates[i]!.rule_id === ruleId) rates.splice(i, 1);
        }
        return;
      }
      if (sql.startsWith('DELETE FROM cashback_cap_period_overrides')) {
        const [ruleId, periodStartIso] = params;
        const idx = overrides.findIndex(
          (o) => o.rule_id === ruleId && o.period_start_iso === periodStartIso,
        );
        if (idx >= 0) overrides.splice(idx, 1);
        return;
      }
      if (
        sql.startsWith('DELETE FROM cashback_cap_rules') &&
        sql.includes('WHERE id = ?')
      ) {
        const [id, userId] = params;
        const idx = rules.findIndex((r) => r.id === id && r.user_id === userId);
        if (idx >= 0) {
          const ruleId = rules[idx]!.id as string;
          rules.splice(idx, 1);
          cascadeRuleIds(new Set([ruleId]));
        }
        return;
      }
      if (sql.startsWith('DELETE FROM cashback_cap_rules')) {
        const [userId] = params;
        const ids = new Set<string>();
        for (let i = rules.length - 1; i >= 0; i -= 1) {
          if (rules[i]!.user_id === userId) {
            ids.add(rules[i]!.id as string);
            rules.splice(i, 1);
          }
        }
        cascadeRuleIds(ids);
        return;
      }
      throw new Error(`unhandled runAsync SQL: ${sql}`);
    },
  };

  return { db: db as unknown as AppDatabase, rules, rates, overrides };
}

const baseInput = {
  accountId: 'card-1',
  periodKind: 'statement_month' as const,
  capMinor: 50_000,
  percentBps: [500, 1000],
};

describe('cashback cap storage CRUD', () => {
  beforeEach(() => {
    mockIdSeq = 0;
  });

  it('creates a rule with sorted unique bps, sortOrder 0, and listed cap', async () => {
    const { db } = createMemoryDb();
    const created = await createCashbackCapRule(db, 'u1', baseInput);
    expect(created).toEqual({
      id: 'cap-1',
      userId: 'u1',
      accountId: 'card-1',
      periodKind: 'statement_month',
      capMinor: 50_000,
      percentBps: [500, 1000],
      sortOrder: 0,
    });
    const listed = await listCashbackCapRules(db, 'u1');
    expect(listed).toEqual([created]);
    expect(listed[0]!.capMinor).toBe(50_000);
    expect(listed[0]!.sortOrder).toBe(0);
    expect(listed[0]!.percentBps).toEqual([500, 1000]);
  });

  it('dedupes percentBps', async () => {
    const { db } = createMemoryDb();
    const created = await createCashbackCapRule(db, 'u1', {
      ...baseInput,
      percentBps: [1000, 500, 500],
    });
    expect(created.percentBps).toEqual([500, 1000]);
    expect((await listCashbackCapRules(db, 'u1'))[0]!.percentBps).toEqual([
      500, 1000,
    ]);
  });

  it('assigns sortOrder 1 to the second rule on the same user', async () => {
    const { db } = createMemoryDb();
    const first = await createCashbackCapRule(db, 'u1', baseInput);
    const second = await createCashbackCapRule(db, 'u1', {
      ...baseInput,
      accountId: 'card-2',
    });
    expect(first.sortOrder).toBe(0);
    expect(second.sortOrder).toBe(1);
    expect((await listCashbackCapRules(db, 'u1')).map((r) => r.sortOrder)).toEqual(
      [0, 1],
    );
  });

  it('allows a ₹0 cap', async () => {
    const { db } = createMemoryDb();
    const created = await createCashbackCapRule(db, 'u1', {
      ...baseInput,
      capMinor: 0,
    });
    expect(created.capMinor).toBe(0);
    expect((await listCashbackCapRules(db, 'u1'))[0]!.capMinor).toBe(0);
  });

  it('rejects empty percentBps', async () => {
    const { db } = createMemoryDb();
    try {
      await createCashbackCapRule(db, 'u1', { ...baseInput, percentBps: [] });
      throw new Error('expected ZodError');
    } catch (e) {
      expect(e).toBeInstanceOf(ZodError);
      expect((e as ZodError).issues[0]?.message).toMatch(
        /Pick at least one cashback %/i,
      );
    }
  });

  it('rejects a blank accountId with a pick-a-credit-card message', async () => {
    const { db } = createMemoryDb();
    try {
      await createCashbackCapRule(db, 'u1', { ...baseInput, accountId: '' });
      throw new Error('expected ZodError');
    } catch (e) {
      expect(e).toBeInstanceOf(ZodError);
      expect((e as ZodError).issues[0]?.message).toMatch(/Pick a credit card/i);
    }
  });

  it('rejects a negative cap', async () => {
    const { db } = createMemoryDb();
    try {
      await createCashbackCapRule(db, 'u1', { ...baseInput, capMinor: -1 });
      throw new Error('expected ZodError');
    } catch (e) {
      expect(e).toBeInstanceOf(ZodError);
      expect((e as ZodError).issues[0]?.message).toMatch(
        /Cap must be zero or more/i,
      );
    }
  });

  it('rejects a second rule on the same card that shares a %', async () => {
    const { db } = createMemoryDb();
    await createCashbackCapRule(db, 'u1', {
      ...baseInput,
      percentBps: [500],
    });
    try {
      await createCashbackCapRule(db, 'u1', {
        ...baseInput,
        percentBps: [500, 1000],
        capMinor: 10_000,
      });
      throw new Error('expected CashbackCapRuleError');
    } catch (e) {
      expect(e).toBeInstanceOf(CashbackCapRuleError);
      expect((e as CashbackCapRuleError).message).toContain(
        formatPercentLabel(500),
      );
    }
    expect(await listCashbackCapRules(db, 'u1')).toHaveLength(1);
  });

  it('allows the same % on a different card', async () => {
    const { db } = createMemoryDb();
    await createCashbackCapRule(db, 'u1', {
      ...baseInput,
      percentBps: [500],
    });
    const other = await createCashbackCapRule(db, 'u1', {
      ...baseInput,
      accountId: 'card-2',
      percentBps: [500],
    });
    expect(other.accountId).toBe('card-2');
    expect(other.percentBps).toEqual([500]);
    expect(await listCashbackCapRules(db, 'u1')).toHaveLength(2);
  });

  it('lets an update keep its own % and change cap / periodKind', async () => {
    const { db } = createMemoryDb();
    const created = await createCashbackCapRule(db, 'u1', baseInput);
    const updated = await updateCashbackCapRule(db, 'u1', created.id, {
      accountId: 'card-1',
      periodKind: 'calendar_month',
      capMinor: 10_000,
      percentBps: [500, 1000],
    });
    expect(updated.percentBps).toEqual([500, 1000]);
    expect(updated.periodKind).toBe('calendar_month');
    expect(updated.capMinor).toBe(10_000);
    expect(updated.sortOrder).toBe(0);
    const listed = await listCashbackCapRules(db, 'u1');
    expect(listed).toHaveLength(1);
    expect(listed[0]!.periodKind).toBe('calendar_month');
    expect(listed[0]!.capMinor).toBe(10_000);
  });

  it('throws when updating a missing rule', async () => {
    const { db } = createMemoryDb();
    await expect(
      updateCashbackCapRule(db, 'u1', 'missing', baseInput),
    ).rejects.toBeInstanceOf(CashbackCapRuleError);
    await expect(
      updateCashbackCapRule(db, 'u1', 'missing', baseInput),
    ).rejects.toThrow('Cap rule not found.');
  });

  it('rejects an update that clashes with another rule on the same card', async () => {
    const { db } = createMemoryDb();
    await createCashbackCapRule(db, 'u1', {
      ...baseInput,
      percentBps: [500],
    });
    const other = await createCashbackCapRule(db, 'u1', {
      ...baseInput,
      percentBps: [1000],
    });
    await expect(
      updateCashbackCapRule(db, 'u1', other.id, {
        ...baseInput,
        percentBps: [500],
      }),
    ).rejects.toBeInstanceOf(CashbackCapRuleError);
    await expect(
      updateCashbackCapRule(db, 'u1', other.id, {
        ...baseInput,
        percentBps: [500],
      }),
    ).rejects.toThrow(formatPercentLabel(500));
    expect((await listCashbackCapRules(db, 'u1'))[1]!.percentBps).toEqual([
      1000,
    ]);
  });

  it('lists rules for one account only', async () => {
    const { db } = createMemoryDb();
    const card1 = await createCashbackCapRule(db, 'u1', baseInput);
    await createCashbackCapRule(db, 'u1', {
      ...baseInput,
      accountId: 'card-2',
      percentBps: [200],
    });
    const listed = await listCashbackCapRulesForAccount(db, 'u1', 'card-1');
    expect(listed.map((r) => r.id)).toEqual([card1.id]);
    expect(listed.every((r) => r.accountId === 'card-1')).toBe(true);
  });

  it('counts rules for that user only', async () => {
    const { db } = createMemoryDb();
    await createCashbackCapRule(db, 'u1', baseInput);
    await createCashbackCapRule(db, 'u1', {
      ...baseInput,
      accountId: 'card-2',
    });
    await createCashbackCapRule(db, 'u2', {
      ...baseInput,
      percentBps: [250],
    });
    expect(await countCashbackCapRules(db, 'u1')).toBe(2);
    expect(await countCashbackCapRules(db, 'u2')).toBe(1);
  });

  it('deletes one rule and leaves the other', async () => {
    const { db } = createMemoryDb();
    const first = await createCashbackCapRule(db, 'u1', {
      ...baseInput,
      percentBps: [500],
    });
    const second = await createCashbackCapRule(db, 'u1', {
      ...baseInput,
      percentBps: [1000],
    });
    await deleteCashbackCapRule(db, 'u1', first.id);
    const listed = await listCashbackCapRules(db, 'u1');
    expect(listed.map((r) => r.id)).toEqual([second.id]);
  });

  it('upserts a period override, updates it, then deletes on null', async () => {
    const { db } = createMemoryDb();
    const rule = await createCashbackCapRule(db, 'u1', baseInput);
    await upsertCashbackCapPeriodOverride(db, 'u1', rule.id, '2026-04-01', 100);
    expect(await listCashbackCapPeriodOverrides(db, 'u1')).toEqual([
      {
        ruleId: rule.id,
        periodStartIso: '2026-04-01',
        reversalOverrideMinor: 100,
      },
    ]);
    await upsertCashbackCapPeriodOverride(db, 'u1', rule.id, '2026-04-01', 250);
    expect(await listCashbackCapPeriodOverrides(db, 'u1')).toEqual([
      {
        ruleId: rule.id,
        periodStartIso: '2026-04-01',
        reversalOverrideMinor: 250,
      },
    ]);
    await upsertCashbackCapPeriodOverride(db, 'u1', rule.id, '2026-04-01', null);
    expect(await listCashbackCapPeriodOverrides(db, 'u1')).toEqual([]);
  });

  it('throws when overriding a missing rule', async () => {
    const { db } = createMemoryDb();
    await expect(
      upsertCashbackCapPeriodOverride(db, 'u1', 'missing', '2026-04-01', 100),
    ).rejects.toBeInstanceOf(CashbackCapRuleError);
    await expect(
      upsertCashbackCapPeriodOverride(db, 'u1', 'missing', '2026-04-01', 100),
    ).rejects.toThrow('Cap rule not found.');
  });

  it('rejects a negative or fractional reversal override', async () => {
    const { db } = createMemoryDb();
    const rule = await createCashbackCapRule(db, 'u1', baseInput);
    await expect(
      upsertCashbackCapPeriodOverride(db, 'u1', rule.id, '2026-04-01', -1),
    ).rejects.toBeInstanceOf(CashbackCapRuleError);
    await expect(
      upsertCashbackCapPeriodOverride(db, 'u1', rule.id, '2026-04-01', -1),
    ).rejects.toThrow('Reversal must be zero or more.');
    await expect(
      upsertCashbackCapPeriodOverride(db, 'u1', rule.id, '2026-04-01', 1.5),
    ).rejects.toThrow('Reversal must be zero or more.');
  });

  it('allows a zero reversal override', async () => {
    const { db } = createMemoryDb();
    const rule = await createCashbackCapRule(db, 'u1', baseInput);
    await upsertCashbackCapPeriodOverride(db, 'u1', rule.id, '2026-04-01', 0);
    expect(await listCashbackCapPeriodOverrides(db, 'u1')).toEqual([
      {
        ruleId: rule.id,
        periodStartIso: '2026-04-01',
        reversalOverrideMinor: 0,
      },
    ]);
  });

  it('wipes only that user on deleteAll', async () => {
    const { db } = createMemoryDb();
    await createCashbackCapRule(db, 'u1', baseInput);
    await createCashbackCapRule(db, 'u1', {
      ...baseInput,
      accountId: 'card-2',
    });
    const other = await createCashbackCapRule(db, 'u2', {
      ...baseInput,
      percentBps: [250],
    });
    await deleteAllCashbackCapRulesForUser(db, 'u1');
    expect(await listCashbackCapRules(db, 'u1')).toEqual([]);
    expect(await countCashbackCapRules(db, 'u1')).toBe(0);
    const left = await listCashbackCapRules(db, 'u2');
    expect(left.map((r) => r.id)).toEqual([other.id]);
  });

  it('lists and counts nothing for an empty user', async () => {
    const { db } = createMemoryDb();
    expect(await listCashbackCapRules(db, 'u1')).toEqual([]);
    expect(await countCashbackCapRules(db, 'u1')).toBe(0);
  });

  it('throws on an unknown period_kind when listing', async () => {
    const { db, rules } = createMemoryDb();
    rules.push({
      id: 'raw-1',
      user_id: 'u1',
      account_id: 'card-1',
      period_kind: 'nope',
      cap_minor: 0,
      sort_order: 0,
      created_at: '2026-09-17T00:00:00.000Z',
      updated_at: '2026-09-17T00:00:00.000Z',
    });
    await expect(listCashbackCapRules(db, 'u1')).rejects.toThrow(
      /Unknown period kind/,
    );
  });

  it('never lists or counts another user’s rules', async () => {
    const { db } = createMemoryDb();
    await createCashbackCapRule(db, 'u2', baseInput);
    expect(await listCashbackCapRules(db, 'u1')).toEqual([]);
    expect(await countCashbackCapRules(db, 'u1')).toBe(0);
    expect(await listCashbackCapRulesForAccount(db, 'u1', 'card-1')).toEqual([]);
    expect(await listCashbackCapPeriodOverrides(db, 'u1')).toEqual([]);
  });
});
