/**
 * Load transaction detail + refund link graph (§10.8.1) + running balances.
 * Pass `enabled: enterReady` on the sheet route so SQLite waits for the slide.
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import {
  ARCHIVED_ACCOUNT_CLOSED_MESSAGE,
  transactionTouchesArchivedAccount,
} from '@/domain/accounts';
import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  DEFAULT_TIME_DISPLAY_FORMAT,
  type DateDisplayFormat,
  type TimeDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  enrichTransactionsAsGlobalRecent,
  getAccount,
  getCategory,
  getPayee,
  getPaymentMode,
  getSubcategory,
  getTransaction,
  getTransactionDetailRunningBalances,
  listLinkedChildren,
  loadTagNameMap,
  openAppDatabase,
  setTransactionReconciled,
  type GlobalRecentTransaction,
  type Transaction,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';

export function useTransactionDetail(
  transactionId: string | undefined,
  options?: { enabled?: boolean },
) {
  const enabled = options?.enabled ?? true;
  const { userId } = useDataMode();
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [linkedChildren, setLinkedChildren] = useState<GlobalRecentTransaction[]>(
    [],
  );
  const [linkedOriginal, setLinkedOriginal] =
    useState<GlobalRecentTransaction | null>(null);
  const [accountName, setAccountName] = useState<string | null>(null);
  const [accountIcon, setAccountIcon] = useState<string | null>(null);
  const [accountType, setAccountType] = useState<string | null>(null);
  const [transferToName, setTransferToName] = useState<string | null>(null);
  const [transferToIcon, setTransferToIcon] = useState<string | null>(null);
  const [transferToType, setTransferToType] = useState<string | null>(null);
  const [categoryName, setCategoryName] = useState<string | null>(null);
  const [categoryIcon, setCategoryIcon] = useState<string | null>(null);
  /** Expense category investment flag — Inv badge on detail category field. */
  const [categoryIsInvestment, setCategoryIsInvestment] = useState(false);
  const [subcategoryName, setSubcategoryName] = useState<string | null>(null);
  const [subcategoryIcon, setSubcategoryIcon] = useState<string | null>(null);
  const [paymentModeName, setPaymentModeName] = useState<string | null>(null);
  const [paymentModeIcon, setPaymentModeIcon] = useState<string | null>(null);
  const [payeeName, setPayeeName] = useState<string | null>(null);
  const [payeeIcon, setPayeeIcon] = useState<string | null>(null);
  const [tagNames, setTagNames] = useState<string[]>([]);
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [dateDisplayFormat, setDateDisplayFormat] =
    useState<DateDisplayFormat>(DEFAULT_DATE_DISPLAY_FORMAT);
  const [timeDisplayFormat, setTimeDisplayFormat] =
    useState<TimeDisplayFormat>(DEFAULT_TIME_DISPLAY_FORMAT);
  const [amountDisplayFormat, setAmountDisplayFormat] =
    useState<AmountDisplayFormat>(DEFAULT_AMOUNT_DISPLAY_FORMAT);
  /** Primary / From account balance after this line; null = hide caption. */
  const [balanceAfterMinor, setBalanceAfterMinor] = useState<number | null>(
    null,
  );
  /** Transfer To account balance after this line; null = hide / non-transfer. */
  const [transferToBalanceAfterMinor, setTransferToBalanceAfterMinor] =
    useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [touchesArchivedAccount, setTouchesArchivedAccount] = useState(false);
  /** Avoid overlapping reconcile writes from rapid taps. */
  const reconcileBusyRef = useRef(false);

  const clearBalances = useCallback(() => {
    setBalanceAfterMinor(null);
    setTransferToBalanceAfterMinor(null);
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!enabled) return;
      let cancelled = false;
      (async () => {
        if (!userId || !transactionId) {
          if (!cancelled) {
            setLoadError('Missing transaction.');
            clearBalances();
            setLoading(false);
          }
          return;
        }
        try {
          const db = await openAppDatabase();
          const txn = await getTransaction(db, userId, transactionId);
          if (!txn) {
            if (!cancelled) {
              setLoadError('Transaction not found.');
              setTransaction(null);
              clearBalances();
              setLoading(false);
            }
            return;
          }

          const primaryAccountId =
            txn.type === 'income' ? txn.inflowAccountId : txn.outflowAccountId;

          const [
            children,
            original,
            profile,
            account,
            transferAccount,
            category,
            sub,
            mode,
            payee,
            tagNameMap,
          ] = await Promise.all([
            listLinkedChildren(db, userId, txn.id),
            txn.linkedTransactionId
              ? getTransaction(db, userId, txn.linkedTransactionId)
              : Promise.resolve(null),
            getUserProfile(db, userId),
            primaryAccountId
              ? getAccount(db, userId, primaryAccountId)
              : Promise.resolve(null),
            txn.type === 'transfer' && txn.inflowAccountId
              ? getAccount(db, userId, txn.inflowAccountId)
              : Promise.resolve(null),
            txn.categoryId
              ? getCategory(db, userId, txn.categoryId)
              : Promise.resolve(null),
            txn.subcategoryId
              ? getSubcategory(db, userId, txn.subcategoryId)
              : Promise.resolve(null),
            txn.paymentModeId
              ? getPaymentMode(db, userId, txn.paymentModeId)
              : Promise.resolve(null),
            txn.payeeId
              ? getPayee(db, userId, txn.payeeId)
              : Promise.resolve(null),
            loadTagNameMap(db, userId, txn.tagIds),
          ]);

          const partnersRaw: Transaction[] = [];
          if (original) partnersRaw.push(original);
          partnersRaw.push(...children);

          const [partnersEnriched, balances] = await Promise.all([
            enrichTransactionsAsGlobalRecent(db, userId, partnersRaw),
            // Cache-first + slim recompute; openings from accounts already loaded.
            getTransactionDetailRunningBalances(db, userId, txn, {
              primaryOpeningMinor: account?.openingBalanceMinor ?? null,
              transferToOpeningMinor:
                transferAccount?.openingBalanceMinor ?? null,
            }),
          ]);
          const linkedOriginalRow = original
            ? (partnersEnriched.find((p) => p.id === original.id) ?? null)
            : null;
          const linkedChildRows = children
            .map((c) => partnersEnriched.find((p) => p.id === c.id))
            .filter((p): p is GlobalRecentTransaction => p != null);

          const tagNameList = txn.tagIds
            .map((id) => tagNameMap.get(id))
            .filter((n): n is string => Boolean(n));

          if (cancelled) return;

          setTransaction(txn);
          setLinkedChildren(linkedChildRows);
          setLinkedOriginal(linkedOriginalRow);
          setAccountName(account?.name ?? null);
          setAccountIcon(account?.icon ?? null);
          setAccountType(account?.type ?? null);
          setTransferToName(transferAccount?.name ?? null);
          setTransferToIcon(transferAccount?.icon ?? null);
          setTransferToType(transferAccount?.type ?? null);
          setTouchesArchivedAccount(
            transactionTouchesArchivedAccount(
              account?.isArchived === true,
              transferAccount?.isArchived === true,
            ),
          );
          setCategoryName(category?.name ?? null);
          setCategoryIcon(category?.icon ?? null);
          setCategoryIsInvestment(category?.isInvestment === true);
          setSubcategoryName(sub?.name ?? null);
          setSubcategoryIcon(sub?.icon ?? null);
          setPaymentModeName(mode?.name ?? null);
          setPaymentModeIcon(mode?.icon ?? null);
          setPayeeName(payee?.name ?? null);
          setPayeeIcon(payee?.icon ?? null);
          setTagNames(tagNameList);
          setBalanceAfterMinor(balances.primaryBalanceAfterMinor);
          setTransferToBalanceAfterMinor(balances.transferToBalanceAfterMinor);
          if (profile) {
            setCurrencySymbol(profile.currencySymbol);
            setDateDisplayFormat(profile.dateDisplayFormat);
            setTimeDisplayFormat(profile.timeDisplayFormat);
            setAmountDisplayFormat(profile.amountDisplayFormat);
          }
          setLoadError(null);
          setLoading(false);
        } catch (e) {
          if (!cancelled) {
            setLoadError(
              e instanceof Error ? e.message : 'Could not load transaction.',
            );
            clearBalances();
            setLoading(false);
          }
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [enabled, userId, transactionId, clearBalances]),
  );

  /**
   * Detail-only quick toggle: optimistic UI, reverts and throws on failure.
   */
  const setIsReconciled = useCallback(
    async (next: boolean) => {
      if (!userId || !transaction) {
        throw new Error('Transaction not loaded.');
      }
      if (touchesArchivedAccount) {
        throw new Error(ARCHIVED_ACCOUNT_CLOSED_MESSAGE);
      }
      if (transaction.isReconciled === next) return;
      if (reconcileBusyRef.current) return;

      const previous = transaction.isReconciled;
      const txnId = transaction.id;
      reconcileBusyRef.current = true;
      setTransaction((prev) =>
        prev ? { ...prev, isReconciled: next } : prev,
      );

      try {
        const db = await openAppDatabase();
        const saved = await setTransactionReconciled(db, userId, txnId, next);
        setTransaction(saved);
      } catch (e) {
        setTransaction((prev) =>
          prev ? { ...prev, isReconciled: previous } : prev,
        );
        throw e;
      } finally {
        reconcileBusyRef.current = false;
      }
    },
    [userId, transaction, touchesArchivedAccount],
  );

  return {
    transaction,
    linkedChildren,
    linkedOriginal,
    accountName,
    accountIcon,
    accountType,
    transferToName,
    transferToIcon,
    transferToType,
    categoryName,
    categoryIcon,
    categoryIsInvestment,
    subcategoryName,
    subcategoryIcon,
    paymentModeName,
    paymentModeIcon,
    payeeName,
    payeeIcon,
    tagNames,
    currencySymbol,
    dateDisplayFormat,
    timeDisplayFormat,
    amountDisplayFormat,
    balanceAfterMinor,
    transferToBalanceAfterMinor,
    loading,
    loadError,
    touchesArchivedAccount,
    setIsReconciled,
  };
}
