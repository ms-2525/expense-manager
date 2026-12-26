/**
 * Load all transactions + name maps for export summary and workbook.
 */

import { budgetCategoryFlow } from '@/features/budget/domain/flow';
import { listBudgets } from '@/features/budget/storage/store';
import {
  groupAliasesByPayee,
  listPayeeAliasesForUser,
} from '@/features/smsPayeeAliases/storage/store';
import {
  listAllBillTrackerNoteAttachments,
  listAllBillTrackerNotes,
  listBillTrackers,
} from '@/features/billTracker';
import type { AppDatabase } from '@/storage/local';
import { runDbReadSnapshot } from '@/storage/local/dbWrite';
import {
  getMasterScopeMap,
  listAccountTypes,
  listAccountsIncludingArchived,
  listAllAccountNoteAttachments,
  listAllAccountNotes,
  listAllAttachments,
  listAllSubcategories,
  listAllTransactions,
  listCashbackRates,
  listCategories,
  listPaymentModes,
  listPayees,
  listRecurringTemplates,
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
import { joinExportList } from './headers';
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
  return runDbReadSnapshot(db, () => loadExportDataInSnapshot(db, userId));
}

async function loadExportDataInSnapshot(
  db: AppDatabase,
  userId: string,
): Promise<LoadedExportData> {
  const [
    transactions,
    accounts,
    accountTypes,
    categories,
    subcategories,
    paymentModes,
    payees,
    tags,
    cashbackRates,
    attachments,
    scopes,
    accountNotes,
    accountNoteAttachments,
    billTrackers,
    billTrackerNotes,
    billTrackerNoteAttachments,
    recurringTemplates,
    budgets,
    payeeAliases,
  ] = await Promise.all([
    listAllTransactions(db, userId),
    listAccountsIncludingArchived(db, userId),
    listAccountTypes(db, userId),
    listCategories(db, userId, { allAccounts: true }),
    listAllSubcategories(db, userId, { allAccounts: true }),
    listPaymentModes(db, userId, { allAccounts: true }),
    listPayees(db, userId, { allAccounts: true }),
    listTags(db, userId, { allAccounts: true }),
    listCashbackRates(db, userId, { allAccounts: true }),
    listAllAttachments(db, userId),
    getMasterScopeMap(db, userId),
    listAllAccountNotes(db, userId),
    listAllAccountNoteAttachments(db, userId),
    listBillTrackers(db, userId),
    listAllBillTrackerNotes(db, userId),
    listAllBillTrackerNoteAttachments(db, userId),
    listRecurringTemplates(db, userId),
    listBudgets(db, userId),
    listPayeeAliasesForUser(db, userId),
  ]);

  const aliasesByPayee = groupAliasesByPayee(payeeAliases);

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

  const recurringTemplateName = new Map(
    recurringTemplates
      .map((r) => [r.id, r.name?.trim() ?? ''] as const)
      .filter(([, name]) => name.length > 0),
  );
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

  const catById = new Map(categories.map((c) => [c.id, c]));
  const summary = buildExportSummary(
    transactions.map((t) => ({
      type: t.type,
      outflowAccountId: t.outflowAccountId,
      inflowAccountId: t.inflowAccountId,
      categoryIsInvestment:
        t.type === 'expense' &&
        t.categoryId != null &&
        catById.get(t.categoryId)?.isInvestment === true,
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

  const noteByAccountId = new Map(
    accountNotes.map((n) => [n.accountId, n] as const),
  );
  const accountNoteFilesByNoteId = new Map<string, string[]>();
  for (const att of accountNoteAttachments) {
    const list = accountNoteFilesByNoteId.get(att.accountNoteId) ?? [];
    list.push(att.originalFilename);
    accountNoteFilesByNoteId.set(att.accountNoteId, list);
  }

  const noteByTrackerId = new Map(
    billTrackerNotes.map((n) => [n.trackerId, n] as const),
  );
  const trackerNoteFilesByNoteId = new Map<string, string[]>();
  for (const att of billTrackerNoteAttachments) {
    const list = trackerNoteFilesByNoteId.get(att.noteId) ?? [];
    list.push(att.originalFilename);
    trackerNoteFilesByNoteId.set(att.noteId, list);
  }

  const masters: MasterExportPayload = {
    accounts: accounts.map((a) => {
      const note = noteByAccountId.get(a.id);
      return {
        name: a.name,
        accountType: a.type,
        icon: a.icon,
        isCreditCard: a.isCreditCard,
        openingBalanceMinor: a.openingBalanceMinor,
        openingAsOfDate: a.openingAsOfDate,
        currentBalanceMinor:
          balanceMaps.currentBalanceByAccountId.get(a.id) ??
          a.openingBalanceMinor,
        creditLimitMinor: a.creditLimitMinor,
        billingCycleDay: a.billingCycleDay,
        paymentGracePeriodDays: a.paymentDueDay,
        minimumBalanceMinor: a.minimumBalanceMinor,
        isArchived: a.isArchived,
        rewardPointValuePaise: a.rewardPointValuePaise,
        notes: note?.body ?? '',
        attachments: joinExportList(
          note ? (accountNoteFilesByNoteId.get(note.id) ?? []) : [],
        ),
        sortOrder: a.sortOrder,
        colorHex: a.colorHex,
      };
    }),
    accountTypes: accountTypes.map((t) => ({
      name: t.name,
      isCreditCard: t.isCreditCard,
      isSystem: t.isSystem,
      sortOrder: t.sortOrder,
    })),
    billTrackers: billTrackers.map((t) => {
      const note = noteByTrackerId.get(t.id);
      return {
        name: t.name,
        icon: t.icon,
        billingCycleDay: t.billingCycleDay,
        paymentGracePeriodDays: t.paymentGraceDays,
        notes: note?.body ?? '',
        attachments: joinExportList(
          note ? (trackerNoteFilesByNoteId.get(note.id) ?? []) : [],
        ),
        sortOrder: t.sortOrder,
      };
    }),
    categories: globalCategories.map((c) => ({
      name: c.name,
      kind: c.kind,
      icon: c.icon,
      isInvestment: c.isInvestment,
      sortOrder: c.sortOrder,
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
              sortOrder: s.sortOrder,
            };
          })
          // Defensive skip for an orphan parent: a blank Category cell would
          // fail master import validation.
          .filter((s) => s.categoryName.length > 0)
      : [],
    paymentModes: isGlobalMode
      ? paymentModes
          .filter((m) => m.accountId == null)
          .map((m) => ({
            name: m.name,
            icon: m.icon,
            sortOrder: m.sortOrder,
          }))
      : [],
    tags: isGlobalTag
      ? tags
          .filter((t) => t.accountId == null)
          .map((t) => ({ name: t.name, sortOrder: t.sortOrder }))
      : [],
    payees: isGlobalPayee
      ? payees
          .filter((p) => p.accountId == null)
          .map((p) => ({
            name: p.name,
            icon: p.icon,
            aliases: (aliasesByPayee.get(p.id) ?? []).join(', '),
            sortOrder: p.sortOrder,
          }))
      : [],
    cashbackRates: isGlobalCb
      ? cashbackRates
          .filter((r) => r.accountId == null)
          .map((r) => ({
            percentBp: r.percentBp,
            sortOrder: r.sortOrder,
          }))
      : [],
    recurring: recurringTemplates.map((r) => ({
      name: r.name ?? '',
      isActive: r.isActive,
      type: r.type,
      incomeAmountMinor: r.incomeAmountMinor,
      expenseAmountMinor: r.expenseAmountMinor,
      transferAmountMinor: r.transferAmountMinor,
      outflowAccountName: r.outflowAccountId
        ? (accountName.get(r.outflowAccountId) ?? '')
        : '',
      inflowAccountName: r.inflowAccountId
        ? (accountName.get(r.inflowAccountId) ?? '')
        : '',
      categoryName: r.categoryId
        ? (categoryName.get(r.categoryId) ?? '')
        : '',
      subcategoryName: r.subcategoryId
        ? (subcategoryName.get(r.subcategoryId) ?? '')
        : '',
      paymentModeName: r.paymentModeId
        ? (paymentModeName.get(r.paymentModeId) ?? '')
        : '',
      tags: joinExportList(
        r.tagIds
          .map((id) => tagNameById.get(id))
          .filter((n): n is string => Boolean(n)),
      ),
      payeeName: r.payeeId ? (payeeName.get(r.payeeId) ?? '') : '',
      remarks: r.remarks ?? '',
      cashbackPercentBp: r.cashbackPercentBp,
      pattern: r.pattern,
      weeklyWeekday: r.weeklyWeekday,
      weeklyDaysMask: r.weeklyDaysMask,
      monthDay: r.monthDay,
      annualMonth: r.annualMonth,
      annualDay: r.annualDay,
      transactionTime: r.transactionTime,
      startDate: r.startDate,
      endDate: r.endDate,
      lastPostedDate: r.lastPostedDate,
      nextDueDate: r.nextDueDate,
      skipDates: r.skipDates,
    })),
    budgets: [...budgets]
      .sort((a, b) => {
        const aCat = categoryName.get(a.categoryId) ?? '';
        const bCat = categoryName.get(b.categoryId) ?? '';
        if (aCat !== bCat) return aCat.localeCompare(bCat);
        const aChild = a.parentBudgetId != null;
        const bChild = b.parentBudgetId != null;
        if (aChild !== bChild) return aChild ? 1 : -1;
        const aSub = a.subcategoryId
          ? (subcategoryName.get(a.subcategoryId) ?? '')
          : '';
        const bSub = b.subcategoryId
          ? (subcategoryName.get(b.subcategoryId) ?? '')
          : '';
        return aSub.localeCompare(bSub);
      })
      .map((b) => {
        const cat = catById.get(b.categoryId);
        const flow = cat
          ? budgetCategoryFlow({
              kind: cat.kind,
              isInvestment: cat.isInvestment,
            })
          : null;
        const kind =
          flow === 'investment'
            ? 'Investment'
            : flow === 'income'
              ? 'Income'
              : flow === 'expense'
                ? 'Expense'
                : '';
        return {
          categoryName: categoryName.get(b.categoryId) ?? '',
          subcategoryName: b.subcategoryId
            ? (subcategoryName.get(b.subcategoryId) ?? '')
            : '',
          role:
            b.parentBudgetId != null ? ('Sub-category' as const) : ('Parent' as const),
          kind,
          grain: b.grain,
          amountMinor: b.amountMinor,
          startIso: b.startIso,
          endIso: b.endIso,
        };
      }),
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
      recurringTemplateName,
    },
    accounts: accountMeta,
    masters,
  };
}
