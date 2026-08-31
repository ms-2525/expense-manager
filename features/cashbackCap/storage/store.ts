/**
 * Cashback cap rules — SQLite CRUD.
 */

import { z } from 'zod';

import { formatPercentLabel } from '@/domain/money';

import {
  CASHBACK_CAP_PERIOD_KINDS,
  isCashbackCapPeriodKind,
  type CashbackCapPeriodKind,
  type CashbackCapPeriodOverride,
  type CashbackCapRule,
} from '../domain';
import type { AppDatabase } from '@/storage/local/dbWrite';
import { runDbWrite, withDbTransaction } from '@/storage/local/dbWrite';
import { newId, nowIso } from '@/storage/local/ids';

export class CashbackCapRuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CashbackCapRuleError';
  }
}

const ruleWriteSchema = z.object({
  accountId: z.string().min(1, 'Pick a credit card.'),
  periodKind: z.enum(CASHBACK_CAP_PERIOD_KINDS),
  capMinor: z.number().int().min(0, 'Cap must be zero or more.'),
  percentBps: z
    .array(z.number().int().min(0).max(100_000))
    .min(1, 'Pick at least one cashback %.'),
});

export type CashbackCapRuleWriteInput = z.input<typeof ruleWriteSchema>;

type RuleRow = {
  id: string;
  user_id: string;
  account_id: string;
  period_kind: string;
  cap_minor: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

type RateRow = {
  rule_id: string;
  percent_bp: number;
};

type OverrideRow = {
  rule_id: string;
  period_start_iso: string;
  reversal_override_minor: number | null;
  updated_at: string;
};

const RULE_COLS =
  'id, user_id, account_id, period_kind, cap_minor, sort_order, created_at, updated_at';

async function loadRatesForRules(
  db: AppDatabase,
  ruleIds: readonly string[],
): Promise<Map<string, number[]>> {
  const map = new Map<string, number[]>();
  if (ruleIds.length === 0) return map;
  const placeholders = ruleIds.map(() => '?').join(', ');
  const rows = await db.getAllAsync<RateRow>(
    `SELECT rule_id, percent_bp FROM cashback_cap_rule_rates
     WHERE rule_id IN (${placeholders})
     ORDER BY percent_bp ASC`,
    ...ruleIds,
  );
  for (const row of rows) {
    const list = map.get(row.rule_id) ?? [];
    list.push(row.percent_bp);
    map.set(row.rule_id, list);
  }
  return map;
}

function mapRule(row: RuleRow, percentBps: readonly number[]): CashbackCapRule {
  if (!isCashbackCapPeriodKind(row.period_kind)) {
    throw new Error(`Unknown period kind: ${row.period_kind}`);
  }
  return {
    id: row.id,
    userId: row.user_id,
    accountId: row.account_id,
    periodKind: row.period_kind,
    capMinor: row.cap_minor,
    percentBps,
    sortOrder: row.sort_order,
  };
}

export async function listCashbackCapRules(
  db: AppDatabase,
  userId: string,
): Promise<CashbackCapRule[]> {
  const rows = await db.getAllAsync<RuleRow>(
    `SELECT ${RULE_COLS} FROM cashback_cap_rules
     WHERE user_id = ?
     ORDER BY sort_order ASC, created_at ASC`,
    userId,
  );
  const rateMap = await loadRatesForRules(
    db,
    rows.map((r) => r.id),
  );
  return rows.map((r) => mapRule(r, rateMap.get(r.id) ?? []));
}

export async function listCashbackCapRulesForAccount(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<CashbackCapRule[]> {
  const rows = await db.getAllAsync<RuleRow>(
    `SELECT ${RULE_COLS} FROM cashback_cap_rules
     WHERE user_id = ? AND account_id = ?
     ORDER BY sort_order ASC, created_at ASC`,
    userId,
    accountId,
  );
  const rateMap = await loadRatesForRules(
    db,
    rows.map((r) => r.id),
  );
  return rows.map((r) => mapRule(r, rateMap.get(r.id) ?? []));
}

export async function countCashbackCapRules(
  db: AppDatabase,
  userId: string,
): Promise<number> {
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM cashback_cap_rules WHERE user_id = ?`,
    userId,
  );
  return row?.c ?? 0;
}

export async function listCashbackCapPeriodOverrides(
  db: AppDatabase,
  userId: string,
): Promise<CashbackCapPeriodOverride[]> {
  const rows = await db.getAllAsync<OverrideRow>(
    `SELECT o.rule_id, o.period_start_iso, o.reversal_override_minor
     FROM cashback_cap_period_overrides o
     INNER JOIN cashback_cap_rules r ON r.id = o.rule_id
     WHERE r.user_id = ?`,
    userId,
  );
  return rows.map((row) => ({
    ruleId: row.rule_id,
    periodStartIso: row.period_start_iso,
    reversalOverrideMinor: row.reversal_override_minor,
  }));
}

async function assertNoPercentBpClash(
  db: AppDatabase,
  userId: string,
  accountId: string,
  percentBps: readonly number[],
  excludeRuleId?: string,
): Promise<void> {
  if (percentBps.length === 0) return;
  const placeholders = percentBps.map(() => '?').join(', ');
  const params: (string | number)[] = [userId, accountId, ...percentBps];
  let sql = `SELECT rr.percent_bp, r.id FROM cashback_cap_rule_rates rr
    INNER JOIN cashback_cap_rules r ON r.id = rr.rule_id
    WHERE r.user_id = ? AND r.account_id = ?
      AND rr.percent_bp IN (${placeholders})`;
  if (excludeRuleId) {
    sql += ' AND r.id != ?';
    params.push(excludeRuleId);
  }
  const clash = await db.getFirstAsync<{ percent_bp: number }>(sql, ...params);
  if (clash) {
    throw new CashbackCapRuleError(
      `${formatPercentLabel(clash.percent_bp)} is already in another cap rule on this card.`,
    );
  }
}

async function nextSortOrder(db: AppDatabase, userId: string): Promise<number> {
  const row = await db.getFirstAsync<{ m: number | null }>(
    `SELECT MAX(sort_order) AS m FROM cashback_cap_rules WHERE user_id = ?`,
    userId,
  );
  return (row?.m ?? -1) + 1;
}

async function replaceRuleRates(
  db: AppDatabase,
  ruleId: string,
  percentBps: readonly number[],
): Promise<void> {
  await db.runAsync(`DELETE FROM cashback_cap_rule_rates WHERE rule_id = ?`, ruleId);
  for (const bp of percentBps) {
    await db.runAsync(
      `INSERT INTO cashback_cap_rule_rates (rule_id, percent_bp) VALUES (?, ?)`,
      ruleId,
      bp,
    );
  }
}

export async function createCashbackCapRule(
  db: AppDatabase,
  userId: string,
  input: CashbackCapRuleWriteInput,
): Promise<CashbackCapRule> {
  const parsed = ruleWriteSchema.parse(input);
  const uniqueBps = [...new Set(parsed.percentBps)].sort((a, b) => a - b);
  const id = newId();
  const now = nowIso();
  const sortOrder = await nextSortOrder(db, userId);

  let created!: CashbackCapRule;
  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      await assertNoPercentBpClash(db, userId, parsed.accountId, uniqueBps);
      await db.runAsync(
        `INSERT INTO cashback_cap_rules
          (id, user_id, account_id, period_kind, cap_minor, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        id,
        userId,
        parsed.accountId,
        parsed.periodKind,
        parsed.capMinor,
        sortOrder,
        now,
        now,
      );
      await replaceRuleRates(db, id, uniqueBps);
      created = mapRule(
        {
          id,
          user_id: userId,
          account_id: parsed.accountId,
          period_kind: parsed.periodKind,
          cap_minor: parsed.capMinor,
          sort_order: sortOrder,
          created_at: now,
          updated_at: now,
        },
        uniqueBps,
      );
    });
  });
  return created;
}

export async function updateCashbackCapRule(
  db: AppDatabase,
  userId: string,
  ruleId: string,
  input: CashbackCapRuleWriteInput,
): Promise<CashbackCapRule> {
  const parsed = ruleWriteSchema.parse(input);
  const uniqueBps = [...new Set(parsed.percentBps)].sort((a, b) => a - b);
  const now = nowIso();

  let updated!: CashbackCapRule;
  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      const existing = await db.getFirstAsync<RuleRow>(
        `SELECT ${RULE_COLS} FROM cashback_cap_rules WHERE id = ? AND user_id = ?`,
        ruleId,
        userId,
      );
      if (!existing) {
        throw new CashbackCapRuleError('Cap rule not found.');
      }
      await assertNoPercentBpClash(
        db,
        userId,
        parsed.accountId,
        uniqueBps,
        ruleId,
      );
      await db.runAsync(
        `UPDATE cashback_cap_rules SET
          account_id = ?, period_kind = ?, cap_minor = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`,
        parsed.accountId,
        parsed.periodKind,
        parsed.capMinor,
        now,
        ruleId,
        userId,
      );
      await replaceRuleRates(db, ruleId, uniqueBps);
      updated = mapRule(
        {
          ...existing,
          account_id: parsed.accountId,
          period_kind: parsed.periodKind,
          cap_minor: parsed.capMinor,
          updated_at: now,
        },
        uniqueBps,
      );
    });
  });
  return updated;
}

export async function deleteCashbackCapRule(
  db: AppDatabase,
  userId: string,
  ruleId: string,
): Promise<void> {
  await runDbWrite(async () =>
    withDbTransaction(db, async () => {
      await db.runAsync(
        `DELETE FROM cashback_cap_rules WHERE id = ? AND user_id = ?`,
        ruleId,
        userId,
      );
    }),
  );
}

export async function upsertCashbackCapPeriodOverride(
  db: AppDatabase,
  userId: string,
  ruleId: string,
  periodStartIso: string,
  reversalOverrideMinor: number | null,
): Promise<void> {
  const now = nowIso();
  await runDbWrite(async () =>
    withDbTransaction(db, async () => {
      const rule = await db.getFirstAsync<{ id: string }>(
        `SELECT id FROM cashback_cap_rules WHERE id = ? AND user_id = ?`,
        ruleId,
        userId,
      );
      if (!rule) throw new CashbackCapRuleError('Cap rule not found.');
      if (reversalOverrideMinor == null) {
        await db.runAsync(
          `DELETE FROM cashback_cap_period_overrides
           WHERE rule_id = ? AND period_start_iso = ?`,
          ruleId,
          periodStartIso,
        );
        return;
      }
      if (!Number.isInteger(reversalOverrideMinor) || reversalOverrideMinor < 0) {
        throw new CashbackCapRuleError('Reversal must be zero or more.');
      }
      await db.runAsync(
        `INSERT INTO cashback_cap_period_overrides
          (rule_id, period_start_iso, reversal_override_minor, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(rule_id, period_start_iso) DO UPDATE SET
           reversal_override_minor = excluded.reversal_override_minor,
           updated_at = excluded.updated_at`,
        ruleId,
        periodStartIso,
        reversalOverrideMinor,
        now,
      );
    }),
  );
}

export async function deleteAllCashbackCapRulesForUser(
  db: AppDatabase,
  userId: string,
): Promise<void> {
  await db.runAsync(`DELETE FROM cashback_cap_rules WHERE user_id = ?`, userId);
}
