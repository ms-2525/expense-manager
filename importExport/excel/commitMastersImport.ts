/**
 * Create-missing masters from validated candidates (PRD §14.6).
 * Icons applied only on create; existing rows are never updated.
 *
 * Creates go through storage create* APIs inside one SQLite transaction
 * so a mid-fail rolls back every create from this import.
 * Validate before calling so empty / invalid never reach here.
 */

import type { AppDatabase } from '@/storage/local';
import {
  clearAllPaints,
  createCashbackRate,
  createCategory,
  createPaymentMode,
  createPayee,
  createSubcategory,
  createTag,
  listCategories,
  runDbWrite,
  withDbTransaction,
} from '@/storage/local';
import { nameIdentityKey } from '@/domain/masters';
import { replacePayeeAliases } from '@/features/smsPayeeAliases/storage/store';

import type { MasterCreateCandidate } from './validateMastersImport';

export type CommitMastersImportResult = {
  created: {
    categories: number;
    subcategories: number;
    paymentModes: number;
    tags: number;
    payees: number;
    cashbackRates: number;
  };
};

export async function commitMastersImport(
  db: AppDatabase,
  userId: string,
  candidates: readonly MasterCreateCandidate[],
): Promise<CommitMastersImportResult> {
  const created = {
    categories: 0,
    subcategories: 0,
    paymentModes: 0,
    tags: 0,
    payees: 0,
    cashbackRates: 0,
  };

  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
    for (const c of candidates) {
      if (c.kind !== 'category') continue;
      await createCategory(db, userId, {
        name: c.name,
        kind: c.categoryKind,
        icon: c.icon,
        isInvestment: c.isInvestment,
      });
      created.categories += 1;
    }

    for (const c of candidates) {
      if (c.kind === 'payment_mode') {
        await createPaymentMode(db, userId, { name: c.name, icon: c.icon });
        created.paymentModes += 1;
      } else if (c.kind === 'payee') {
        const payee = await createPayee(db, userId, {
          name: c.name,
          icon: c.icon,
        });
        if (c.aliases.length > 0 && payee?.id) {
          await replacePayeeAliases(db, userId, payee.id, c.aliases, {
            alreadyInWrite: true,
          });
        }
        created.payees += 1;
      } else if (c.kind === 'tag') {
        await createTag(db, userId, { name: c.name });
        created.tags += 1;
      } else if (c.kind === 'cashback_rate') {
        await createCashbackRate(db, userId, { percentBp: c.percentBp });
        created.cashbackRates += 1;
      }
    }

    const cats = await listCategories(db, userId, { allAccounts: true });
    const parentByKey = new Map(
      cats
        .filter((c) => c.accountId == null)
        .map((c) => [`${c.kind}|${nameIdentityKey(c.name)}`, c.id] as const),
    );

    for (const c of candidates) {
      if (c.kind !== 'subcategory') continue;
      const parentId = parentByKey.get(
        `${c.categoryKind}|${nameIdentityKey(c.categoryName)}`,
      );
      if (!parentId) {
        throw new Error(
          `Parent category “${c.categoryName}” missing for subcategory “${c.name}”.`,
        );
      }
      await createSubcategory(db, userId, parentId, {
        name: c.name,
        icon: c.icon,
      });
      created.subcategories += 1;
    }
    });
  });

  clearAllPaints();
  return { created };
}
