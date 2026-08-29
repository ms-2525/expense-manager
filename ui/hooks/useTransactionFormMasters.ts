/**
 * Shared master + profile load for new/edit transaction screens.
 * Reloads on focus (gear → Settings → Back) without remounting the form.
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  DEFAULT_TIME_DISPLAY_FORMAT,
  type DateDisplayFormat,
  type TimeDisplayFormat,
} from '@/domain/dates';
import type { OrderedAccountType } from '@/domain/accounts';
import type { MasterScope } from '@/domain/masters';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  getMasterScopeMap,
  getTransaction,
  listAccountTypes,
  listAccounts,
  listAccountsIncludingArchived,
  listAllSubcategories,
  listCashbackRates,
  listCategories,
  listPayees,
  listPaymentModes,
  listTags,
  openAppDatabase,
  peekNextDisplayTxnId,
  type Account,
  type CashbackRate,
  type Category,
  type Payee,
  type PaymentMode,
  type Subcategory,
  type Tag,
  type Transaction,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import type { MasterScopeMap } from '@/ui/components/TransactionForm';
import {
  listOptsForMasterScope,
  resolveSubcategoryListScope,
  titleWithTxnId,
} from '@/ui/hooks/transactionFormMastersUtils';

export type { MasterScopeMap };
export { titleWithTxnId, resolveSubcategoryListScope };

export type UseTransactionFormMastersOptions = {
  /** Peek next T-id for new-transaction header (not used on edit). */
  previewNextDisplayId?: boolean;
  /** When set, loads the transaction once (edit screen). */
  transactionId?: string;
  /** Pre-fill refund link when adding from original detail. */
  linkedToId?: string;
  /**
   * When false, skip SQLite work (keep JS free during enter animation).
   * Default true. Sheet tools pass enter-ready so masters load after the slide settles.
   */
  enabled?: boolean;
  /** Recurring Detail/Edit: include archived pots so the saved account still has a name + grey pill. */
  includeArchivedAccounts?: boolean;
};

function listOpts(scope: MasterScope) {
  return listOptsForMasterScope(scope);
}

export function useTransactionFormMasters(
  options: UseTransactionFormMastersOptions = {},
) {
  const {
    previewNextDisplayId = false,
    transactionId,
    linkedToId,
    enabled = true,
    includeArchivedAccounts = false,
  } = options;
  const { userId } = useDataMode();

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountTypes, setAccountTypes] = useState<OrderedAccountType[]>([]);
  const [groupAccountsByType, setGroupAccountsByType] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [paymentModes, setPaymentModes] = useState<PaymentMode[]>([]);
  const [payees, setPayees] = useState<Payee[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [cashbackRates, setCashbackRates] = useState<CashbackRate[]>([]);
  const [masterScopes, setMasterScopes] = useState<MasterScopeMap | null>(null);
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [dateDisplayFormat, setDateDisplayFormat] =
    useState<DateDisplayFormat>(DEFAULT_DATE_DISPLAY_FORMAT);
  const [timeDisplayFormat, setTimeDisplayFormat] =
    useState<TimeDisplayFormat>(DEFAULT_TIME_DISPLAY_FORMAT);
  const [amountDisplayFormat, setAmountDisplayFormat] =
    useState<AmountDisplayFormat>(DEFAULT_AMOUNT_DISPLAY_FORMAT);
  const [nextDisplayId, setNextDisplayId] = useState<string | null>(null);
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [linkedOriginal, setLinkedOriginal] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const reload = useCallback(() => {
    setLoadError(null);
    setLoading(true);
    setReloadToken((n) => n + 1);
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!enabled) {
        return;
      }
      let cancelled = false;
      (async () => {
        if (!userId) {
          if (!cancelled) {
            setLoadError('Profile not ready.');
            setLoading(false);
          }
          return;
        }
        if (transactionId !== undefined && !transactionId) {
          if (!cancelled) {
            setLoadError('Missing transaction or profile.');
            setLoading(false);
          }
          return;
        }
        try {
          const db = await openAppDatabase();
          const scopes = await getMasterScopeMap(db, userId);
          const subScope = resolveSubcategoryListScope(scopes);

          const masterLoads = Promise.all([
            includeArchivedAccounts
              ? listAccountsIncludingArchived(db, userId)
              : listAccounts(db, userId),
            listAccountTypes(db, userId),
            listCategories(db, userId, listOpts(scopes.category)),
            listAllSubcategories(db, userId, listOpts(subScope)),
            listPaymentModes(db, userId, listOpts(scopes.payment_mode)),
            listPayees(db, userId, listOpts(scopes.payee)),
            listTags(db, userId, listOpts(scopes.tag)),
            listCashbackRates(db, userId, listOpts(scopes.cashback_rate)),
            getUserProfile(db, userId),
            previewNextDisplayId
              ? peekNextDisplayTxnId(db, userId)
              : Promise.resolve(null),
            transactionId
              ? getTransaction(db, userId, transactionId)
              : Promise.resolve(null),
            linkedToId
              ? getTransaction(db, userId, linkedToId)
              : Promise.resolve(null),
          ]);

          const [
            accts,
            types,
            cats,
            subs,
            modes,
            payeeList,
            tagList,
            rates,
            profile,
            upcomingId,
            txnRow,
            linkedToRow,
          ] = await masterLoads;

          if (cancelled) return;

          if (transactionId && !txnRow) {
            setLoadError('Transaction not found.');
            setTransaction(null);
            setLoading(false);
            return;
          }

          // Single paint after load — React 18 batches these; keep updates
          // contiguous so we do not thrash the form screen mid-mount.
          setAccounts(accts);
          setAccountTypes(types.map((t) => ({ name: t.name })));
          setCategories(cats);
          setSubcategories(subs);
          setPaymentModes(modes);
          setPayees(payeeList);
          setTags(tagList);
          setCashbackRates(rates);
          setMasterScopes(scopes);
          if (previewNextDisplayId) {
            setNextDisplayId(upcomingId);
          }
          if (txnRow) {
            setTransaction((prev) => prev ?? txnRow);
          }
          if (linkedToRow) {
            setLinkedOriginal(linkedToRow);
          } else if (txnRow?.linkedTransactionId) {
            const original = await getTransaction(
              db,
              userId,
              txnRow.linkedTransactionId,
            );
            if (!cancelled && original) setLinkedOriginal(original);
          } else {
            setLinkedOriginal(null);
          }
          if (profile) {
            setCurrencySymbol(profile.currencySymbol);
            setDateDisplayFormat(profile.dateDisplayFormat);
            setTimeDisplayFormat(profile.timeDisplayFormat);
            setAmountDisplayFormat(profile.amountDisplayFormat);
            setGroupAccountsByType(profile.groupAccountsByType);
          } else {
            setGroupAccountsByType(false);
          }
          setLoadError(null);
          setLoading(false);
        } catch (e) {
          if (!cancelled) {
            setLoadError(
              e instanceof Error ? e.message : 'Could not load form data.',
            );
            setLoading(false);
          }
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [
      enabled,
      userId,
      previewNextDisplayId,
      transactionId,
      linkedToId,
      reloadToken,
      includeArchivedAccounts,
    ]),
  );

  return {
    accounts,
    accountTypes,
    groupAccountsByType,
    categories,
    subcategories,
    paymentModes,
    payees,
    tags,
    cashbackRates,
    masterScopes,
    currencySymbol,
    dateDisplayFormat,
    timeDisplayFormat,
    amountDisplayFormat,
    nextDisplayId,
    transaction,
    linkedOriginal,
    loading,
    loadError,
    reload,
  };
}
