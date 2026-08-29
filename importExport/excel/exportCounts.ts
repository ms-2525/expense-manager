/**
 * Pure export summary aggregation (grand + per-account I/E/T counts).
 * Transfer participation may count under both accounts; file still has one row per tx.
 */

import { classifyReportingFlow } from '@/domain/money';
import type { TransactionType } from '@/domain/transactions';

import type { ExportAccountCounts, ExportSummary, ImportTypeCounts } from './types';

export type ExportCountLine = {
  type: TransactionType;
  outflowAccountId: string | null;
  inflowAccountId: string | null;
  categoryIsInvestment?: boolean;
};

export type ExportAccountMeta = {
  id: string;
  name: string;
  icon: string | null;
  type: string | null;
};

export function emptyTypeCounts(): ImportTypeCounts {
  return { income: 0, expense: 0, investment: 0, transfer: 0, total: 0 };
}

function bumpType(
  counts: ImportTypeCounts,
  type: TransactionType,
  categoryIsInvestment?: boolean,
): void {
  counts.total += 1;
  const flow = classifyReportingFlow(type, categoryIsInvestment === true);
  if (flow === 'income') counts.income += 1;
  else if (flow === 'investment') counts.investment += 1;
  else if (flow === 'expense') counts.expense += 1;
  else counts.transfer += 1;
}

/**
 * Aggregate export display counts from transaction lines + account list.
 * Accounts with zero rows are omitted. Order follows `accounts` sort.
 */
export function buildExportSummary(
  lines: readonly ExportCountLine[],
  accounts: readonly ExportAccountMeta[],
): ExportSummary {
  const grand = emptyTypeCounts();
  const byId = new Map<string, ExportAccountCounts>();

  for (const a of accounts) {
    byId.set(a.id, {
      accountId: a.id,
      accountName: a.name,
      accountIcon: a.icon,
      accountType: a.type,
      income: 0,
      expense: 0,
      investment: 0,
      transfer: 0,
      rowTotal: 0,
    });
  }

  for (const line of lines) {
    bumpType(grand, line.type, line.categoryIsInvestment);

    const touchIds = new Set<string>();
    if (line.outflowAccountId) touchIds.add(line.outflowAccountId);
    if (line.inflowAccountId) touchIds.add(line.inflowAccountId);

    for (const accountId of touchIds) {
      let bucket = byId.get(accountId);
      if (!bucket) {
        // Account missing from meta (archived/deleted edge) — still show.
        bucket = {
          accountId,
          accountName: 'Unknown account',
          accountIcon: null,
          accountType: null,
          income: 0,
          expense: 0,
          investment: 0,
          transfer: 0,
          rowTotal: 0,
        };
        byId.set(accountId, bucket);
      }
      bucket.rowTotal += 1;
      const flow = classifyReportingFlow(
        line.type,
        line.categoryIsInvestment === true,
      );
      if (flow === 'income') bucket.income += 1;
      else if (flow === 'investment') bucket.investment += 1;
      else if (flow === 'expense') bucket.expense += 1;
      else bucket.transfer += 1;
    }
  }

  const byAccount: ExportAccountCounts[] = [];
  for (const a of accounts) {
    const row = byId.get(a.id);
    if (row && row.rowTotal > 0) byAccount.push(row);
  }
  // Any orphan account buckets not in accounts list
  for (const [id, row] of byId) {
    if (row.rowTotal > 0 && !accounts.some((a) => a.id === id)) {
      byAccount.push(row);
    }
  }

  return { grand, byAccount };
}
