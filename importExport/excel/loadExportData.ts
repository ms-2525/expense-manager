/**
 * Load all transactions + name maps for export summary and workbook.
 */

import type { AppDatabase } from '@/storage/local';
import {
  getMasterScopeMap,
  listAccountsIncludingArchived,
  listAllAttachments,
  listAllSubcategories,
  listAllTransactions,
  listCashbackRates,
  listCategories,
  listPaymentModes,
  listPayees,
  listTags,
  transactionToLedgerDelta,
  type Transaction,
} from '@/storage/local';

import { buildExportSummary, type ExportAccountMeta } from './exportCounts';
import {
  accountWiseTypesFromScopes,
  type MasterExportPayload,
} from './exportMasters';
import { buildExportRunningBalanceMaps } from './exportRunningBalances';
import type { ExportNameMaps } from './exportWorkbook';
import type { ExportSummary } from './types';

export type LoadedExportData = {
  transactions: Transaction[];
  summary: ExportSummary;
  nameMaps: ExportNameMaps;
  accounts: ExportAccountMeta[];
  /** Global master sheets payload (for Include masters toggle). */
  masters: MasterExportPayload;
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
    cashbackRates,
    attachments,
    scopes,
  ] = await Promise.all([
    listAllTransactions(db, userId),
    listAccountsIncludingArchived(db, userId),
    listCategories(db, userId, { allAccounts: true }),
    listAllSubcategories(db, userId, { allAccounts: true }),
    listPaymentModes(db, userId, { allAccounts: true }),
    listPayees(db, userId, { allAccounts: true }),
    listTags(db, userId, { allAccounts: true }),
    listCashbackRates(db, userId, { allAccounts: true }),
    listAllAttachments(db, userId),
    getMasterScopeMap(db, userId),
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

  const attachmentNames = new Map<string, string[]>();
  const attachmentBytesTotal = new Map<string, number>();
  for (const att of attachments) {
    const list = attachmentNames.get(att.transactionId) ?? [];
    list.push(att.originalFilename);
    attachmentNames.set(att.transactionId, list);

    const prev = attachmentBytesTotal.get(att.transactionId) ?? 0;
    attachmentBytesTotal.set(att.transactionId, prev + att.byteSize);
  }

  const displayIdByUuid = new Map(
    transactions.map((t) => [t.id, t.displayId]),
  );

  const deltas = transactions.map(transactionToLedgerDelta);
  const balanceMaps = buildExportRunningBalanceMaps(
    accounts.map((a) => ({
      id: a.id,
      openingBalanceMinor: a.openingBalanceMinor,
    })),
    deltas,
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

  const accountWiseEmpty = accountWiseTypesFromScopes(scopes);
  const isGlobalCat = scopes.category !== 'account_wise';
  const isGlobalSub = scopes.subcategory !== 'account_wise';
  const isGlobalMode = scopes.payment_mode !== 'account_wise';
  const isGlobalTag = scopes.tag !== 'account_wise';
  const isGlobalPayee = scopes.payee !== 'account_wise';
  const isGlobalCb = scopes.cashback_rate !== 'account_wise';

  const globalCategories = isGlobalCat
    ? categories.filter((c) => c.accountId == null)
    : [];
  const catById = new Map(categories.map((c) => [c.id, c]));

  const masters: MasterExportPayload = {
    accounts: accounts.map((a) => ({
      name: a.name,
      accountType: a.type,
      icon: a.icon,
      openingBalanceMinor: a.openingBalanceMinor,
      openingAsOfDate: a.openingAsOfDate,
      currentBalanceMinor:
        balanceMaps.currentBalanceByAccountId.get(a.id) ??
        a.openingBalanceMinor,
      creditLimitMinor: a.creditLimitMinor,
      billingCycleDay: a.billingCycleDay,
      paymentGracePeriodDays: a.paymentDueDay,
      isArchived: a.isArchived,
    })),
    categories: globalCategories.map((c) => ({
      name: c.name,
      kind: c.kind,
      icon: c.icon,
      isInvestment: c.isInvestment,
    })),
    subcategories: isGlobalSub
      ? subcategories
          .filter((s) => s.accountId == null)
          .map((s) => {
            const parent = catById.get(s.categoryId);
            return {
              categoryKind: (parent?.kind ?? 'expense') as 'income' | 'expense',
              categoryName: parent?.name ?? '',
              name: s.name,
              icon: s.icon,
            };
          })
          .filter((s) => s.categoryName.length > 0)
      : [],
    paymentModes: isGlobalMode
      ? paymentModes
          .filter((m) => m.accountId == null)
          .map((m) => ({ name: m.name, icon: m.icon }))
      : [],
    tags: isGlobalTag
      ? tags
          .filter((t) => t.accountId == null)
          .map((t) => ({ name: t.name }))
      : [],
    payees: isGlobalPayee
      ? payees
          .filter((p) => p.accountId == null)
          .map((p) => ({ name: p.name, icon: p.icon }))
      : [],
    cashbackRates: isGlobalCb
      ? cashbackRates
          .filter((r) => r.accountId == null)
          .map((r) => ({ percentBp: r.percentBp }))
      : [],
    accountWiseEmpty,
  };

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
      attachmentNames,
      attachmentBytesTotal,
      outflowBalanceAfterMinor: balanceMaps.outflowBalanceAfterMinor,
      inflowBalanceAfterMinor: balanceMaps.inflowBalanceAfterMinor,
    },
    accounts: accountMeta,
    masters,
  };
}
