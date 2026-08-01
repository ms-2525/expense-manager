/**
 * Load all transactions + name maps for export summary and workbook.
 */

import type { AppDatabase } from '@/storage/local';
import {
  listAccounts,
  listAllSubcategories,
  listAllTransactions,
  listCategories,
  listPaymentModes,
  listPayees,
  listTags,
  type Transaction,
} from '@/storage/local';

import { buildExportSummary, type ExportAccountMeta } from './exportCounts';
import type { ExportNameMaps } from './exportWorkbook';
import type { ExportSummary } from './types';

export type LoadedExportData = {
  transactions: Transaction[];
  summary: ExportSummary;
  nameMaps: ExportNameMaps;
  accounts: ExportAccountMeta[];
};

export async function loadExportData(
  db: AppDatabase,
  userId: string,
): Promise<LoadedExportData> {
  const [
    transactions,
    accounts,
    categories,
    subcategories,
    paymentModes,
    payees,
    tags,
  ] = await Promise.all([
    listAllTransactions(db, userId),
    listAccounts(db, userId),
    listCategories(db, userId, { allAccounts: true }),
    listAllSubcategories(db, userId, { allAccounts: true }),
    listPaymentModes(db, userId, { allAccounts: true }),
    listPayees(db, userId, { allAccounts: true }),
    listTags(db, userId, { allAccounts: true }),
  ]);

  const accountName = new Map(accounts.map((a) => [a.id, a.name]));
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  const subcategoryName = new Map(subcategories.map((s) => [s.id, s.name]));
  const paymentModeName = new Map(paymentModes.map((m) => [m.id, m.name]));
  const payeeName = new Map(payees.map((p) => [p.id, p.name]));
  const tagNameById = new Map(tags.map((t) => [t.id, t.name]));

  const tagNames = new Map<string, string[]>();
  for (const tx of transactions) {
    tagNames.set(
      tx.id,
      tx.tagIds
        .map((id) => tagNameById.get(id))
        .filter((n): n is string => Boolean(n)),
    );
  }

  const displayIdByUuid = new Map(
    transactions.map((t) => [t.id, t.displayId]),
  );

  const accountMeta: ExportAccountMeta[] = accounts.map((a) => ({
    id: a.id,
    name: a.name,
    icon: a.icon,
    type: a.type,
  }));

  const summary = buildExportSummary(
    transactions.map((t) => ({
      type: t.type,
      outflowAccountId: t.outflowAccountId,
      inflowAccountId: t.inflowAccountId,
    })),
    accountMeta,
  );

  return {
    transactions,
    summary,
    nameMaps: {
      accountName,
      categoryName,
      subcategoryName,
      paymentModeName,
      payeeName,
      tagNames,
      displayIdByUuid,
    },
    accounts: accountMeta,
  };
}
