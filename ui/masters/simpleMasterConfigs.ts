/**
 * Per-entity config for SimpleMasterManageScreen (tags / payees / payment modes / cashback).
 * Factories accept optional accountId for Individual manage (ticket 06 Option A).
 */

import { formatBpAsPercent, formatPercentLabel } from '@/domain/money';
import { formatTagLabel, tagNameForStorage } from '@/domain/tags';
import {
  countTransactionTagsUsingTag,
  countTransactionsUsingCashbackRate,
  countTransactionsUsingPayee,
  countTransactionsUsingPaymentMode,
  createCashbackRate,
  createPayee,
  createPaymentMode,
  createTag,
  deleteCashbackRate,
  deletePayee,
  deletePaymentMode,
  deleteTag,
  listCashbackRates,
  listPayees,
  listPaymentModes,
  listTags,
  reorderCashbackRates,
  reorderPayees,
  reorderPaymentModes,
  reorderTags,
  sortCashbackRatesByPercent,
  sortPayeesAlphabetically,
  sortPaymentModesAlphabetically,
  sortTagsAlphabetically,
  updateCashbackRate,
  updatePayee,
  updatePaymentMode,
  updateTag,
  type CashbackRate,
  type Payee,
  type PaymentMode,
  type Tag,
} from '@/storage/local';

import type { SimpleMasterManageConfig } from './SimpleMasterManageScreen';

function listOpts(accountId?: string | null) {
  return accountId ? { accountId } : undefined;
}

export function createTagsManageConfig(
  accountId?: string | null,
): SimpleMasterManageConfig<Tag> {
  const opts = listOpts(accountId);
  return {
    entityLabel: 'tag',
    loadErrorFallback: 'Could not load tags.',
    addAccessibilityLabel: 'Add tag',
    hint: 'Drag ☰ to reorder. Tags appear as overflow pills on transactions.',
    emptyText: 'No tags yet. Tap + to add your first tag.',
    namePlaceholder: 'e.g. Personal',
    nameRequiredBody: 'Enter a tag name.',
    editorTitleCreate: 'New tag',
    editorTitleEdit: 'Edit tag',
    namePrefix: '#',
    normalizeName: tagNameForStorage,
    formatDisplayName: (row) => formatTagLabel(row.name),
    showIcon: false,
    deleteTitle: 'Delete this tag?',
    deleteCancelLabel: 'Keep tag',
    deleteConfirmLabel: 'Delete tag',
    deleteDetailEntityLabel: 'Tag',
    deleteDetailImpactLabel: 'Transaction links',
    messageWhenNoImpact: (name) => `Remove “${name}”?`,
    messageWhenImpact: (name) =>
      `Remove “${name}”? It will be unlinked from transactions.`,
    impactNoneValue: 'None',
    impactValue: (count) => `${count} will be removed`,
    getId: (row) => row.id,
    getName: (row) => row.name,
    fetchRows: (db, userId) => listTags(db, userId, opts),
    reorder: reorderTags,
    sortAlphabetically: (db, userId, direction) =>
      sortTagsAlphabetically(db, userId, direction, opts),
    create: (db, userId, input) =>
      createTag(
        db,
        userId,
        { name: tagNameForStorage(input.name) },
        accountId ? { accountId } : undefined,
      ),
    update: (db, userId, id, input) =>
      updateTag(db, userId, id, { name: tagNameForStorage(input.name) }),
    remove: deleteTag,
    countImpact: countTransactionTagsUsingTag,
  };
}

/** @deprecated Prefer createTagsManageConfig() — Global default. */
export const tagsManageConfig = createTagsManageConfig();

export function createPayeesManageConfig(
  accountId?: string | null,
): SimpleMasterManageConfig<Payee> {
  const opts = listOpts(accountId);
  return {
    entityLabel: 'payee',
    loadErrorFallback: 'Could not load payees.',
    addAccessibilityLabel: 'Add payee',
    hint: 'Drag ☰ to reorder. Payee/payer is optional on transactions.',
    emptyText: 'No payees yet. Tap + to add a person or business.',
    namePlaceholder: 'e.g. Amazon',
    nameRequiredBody: 'Enter a payee name.',
    editorTitleCreate: 'New payee',
    editorTitleEdit: 'Edit payee',
    showIcon: true,
    deleteTitle: 'Delete this payee?',
    deleteCancelLabel: 'Keep payee',
    deleteConfirmLabel: 'Delete payee',
    deleteDetailEntityLabel: 'Payee',
    deleteDetailImpactLabel: 'Transactions',
    messageWhenNoImpact: (name) => `Remove “${name}”?`,
    messageWhenImpact: (name) =>
      `Remove “${name}”? Linked transactions will clear this payee.`,
    impactNoneValue: 'None',
    impactValue: (count) => `${count} will clear payee`,
    getId: (row) => row.id,
    getName: (row) => row.name,
    getIcon: (row) => row.icon,
    fetchRows: (db, userId) => listPayees(db, userId, opts),
    reorder: reorderPayees,
    sortAlphabetically: (db, userId, direction) =>
      sortPayeesAlphabetically(db, userId, direction, opts),
    create: (db, userId, input) =>
      createPayee(db, userId, input, accountId ? { accountId } : undefined),
    update: updatePayee,
    remove: deletePayee,
    countImpact: countTransactionsUsingPayee,
  };
}

export const payeesManageConfig = createPayeesManageConfig();

export function createPaymentModesManageConfig(
  accountId?: string | null,
): SimpleMasterManageConfig<PaymentMode> {
  const opts = listOpts(accountId);
  return {
    entityLabel: 'payment mode',
    loadErrorFallback: 'Could not load payment modes.',
    addAccessibilityLabel: 'Add payment mode',
    hint: 'Drag ☰ to reorder. Order is used on transaction forms.',
    emptyText: 'No payment modes yet. Tap + to add one.',
    namePlaceholder: 'e.g. UPI',
    nameRequiredBody: 'Enter a payment mode name.',
    editorTitleCreate: 'New payment mode',
    editorTitleEdit: 'Edit payment mode',
    showIcon: true,
    deleteTitle: 'Delete this payment mode?',
    deleteCancelLabel: 'Keep mode',
    deleteConfirmLabel: 'Delete mode',
    deleteDetailEntityLabel: 'Mode',
    deleteDetailImpactLabel: 'Transactions',
    messageWhenNoImpact: (name) => `Remove “${name}”?`,
    messageWhenImpact: (name) =>
      `Remove “${name}”? Linked transactions will no longer have a payment mode.`,
    impactNoneValue: 'None',
    impactValue: (count) => `${count} will clear payment mode`,
    getId: (row) => row.id,
    getName: (row) => row.name,
    getIcon: (row) => row.icon,
    fetchRows: (db, userId) => listPaymentModes(db, userId, opts),
    reorder: reorderPaymentModes,
    sortAlphabetically: (db, userId, direction) =>
      sortPaymentModesAlphabetically(db, userId, direction, opts),
    create: (db, userId, input) =>
      createPaymentMode(
        db,
        userId,
        input,
        accountId ? { accountId } : undefined,
      ),
    update: updatePaymentMode,
    remove: deletePaymentMode,
    countImpact: countTransactionsUsingPaymentMode,
  };
}

export const paymentModesManageConfig = createPaymentModesManageConfig();

export function createCashbackRatesManageConfig(
  accountId?: string | null,
): SimpleMasterManageConfig<CashbackRate> {
  const opts = listOpts(accountId);
  return {
    entityLabel: 'cashback rate',
    loadErrorFallback: 'Could not load cashback rates.',
    addAccessibilityLabel: 'Add cashback rate',
    hint: 'Drag ☰ to reorder. These appear as quick picks on expense and income.',
    emptyText: 'No cashback rates yet. Tap + to add a percentage.',
    nameLabel: 'Percentage',
    namePlaceholder: 'e.g. 1.75',
    nameRequiredBody: 'Enter a cashback percentage.',
    nameSuffix: '%',
    nameKeyboardType: 'decimal-pad',
    nameAutoCapitalize: 'none',
    editorTitleCreate: 'New cashback rate',
    editorTitleEdit: 'Edit cashback rate',
    showIcon: false,
    formatDisplayName: (row) => formatPercentLabel(row.percentBp),
    deleteTitle: 'Delete this cashback rate?',
    deleteCancelLabel: 'Keep rate',
    deleteConfirmLabel: 'Delete rate',
    deleteDetailEntityLabel: 'Rate',
    deleteDetailImpactLabel: 'Transactions',
    messageWhenNoImpact: (name) =>
      `Remove ${name}? Saved transactions keep their own percentage.`,
    messageWhenImpact: (name) =>
      `Remove ${name}? Saved transactions keep their own percentage.`,
    impactNoneValue: 'None (value is copied onto each transaction)',
    impactValue: () => 'None (value is copied onto each transaction)',
    getId: (row) => row.id,
    getName: (row) => formatBpAsPercent(row.percentBp),
    fetchRows: (db, userId) => listCashbackRates(db, userId, opts),
    reorder: reorderCashbackRates,
    sortAlphabetically: (db, userId, direction) =>
      sortCashbackRatesByPercent(db, userId, direction, opts),
    create: (db, userId, input) =>
      createCashbackRate(
        db,
        userId,
        { percent: input.name },
        accountId ? { accountId } : undefined,
      ),
    update: (db, userId, id, input) =>
      updateCashbackRate(db, userId, id, { percent: input.name }),
    remove: deleteCashbackRate,
    countImpact: countTransactionsUsingCashbackRate,
  };
}

export const cashbackRatesManageConfig = createCashbackRatesManageConfig();
