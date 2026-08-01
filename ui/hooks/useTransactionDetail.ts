/**
 * Load transaction detail + refund link graph (§10.8.1).
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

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
  getAccount,
  getCategory,
  getPayee,
  getPaymentMode,
  getSubcategory,
  getTransaction,
  listLinkedChildren,
  listTags,
  openAppDatabase,
  type Transaction,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';

export type LinkedChildDisplay = {
  transaction: Transaction;
  categoryName: string | null;
  categoryIcon: string | null;
};

export function useTransactionDetail(transactionId: string | undefined) {
  const { userId } = useDataMode();
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [linkedChildren, setLinkedChildren] = useState<LinkedChildDisplay[]>([]);
  const [linkedOriginal, setLinkedOriginal] = useState<Transaction | null>(null);
  const [accountName, setAccountName] = useState<string | null>(null);
  const [accountIcon, setAccountIcon] = useState<string | null>(null);
  const [accountType, setAccountType] = useState<string | null>(null);
  const [transferToName, setTransferToName] = useState<string | null>(null);
  const [transferToIcon, setTransferToIcon] = useState<string | null>(null);
  const [transferToType, setTransferToType] = useState<string | null>(null);
  const [categoryName, setCategoryName] = useState<string | null>(null);
  const [categoryIcon, setCategoryIcon] = useState<string | null>(null);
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
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        if (!userId || !transactionId) {
          if (!cancelled) {
            setLoadError('Missing transaction.');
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
              setLoading(false);
            }
            return;
          }

          const children = await listLinkedChildren(db, userId, txn.id);
          const linkedChildRows: LinkedChildDisplay[] = [];
          for (const child of children) {
            const childCat = child.categoryId
              ? await getCategory(db, userId, child.categoryId)
              : null;
            linkedChildRows.push({
              transaction: child,
              categoryName: childCat?.name ?? null,
              categoryIcon: childCat?.icon ?? null,
            });
          }
          const original = txn.linkedTransactionId
            ? await getTransaction(db, userId, txn.linkedTransactionId)
            : null;

          const profile = await getUserProfile(db, userId);
          const primaryAccountId =
            txn.type === 'income' ? txn.inflowAccountId : txn.outflowAccountId;
          const account = primaryAccountId
            ? await getAccount(db, userId, primaryAccountId)
            : null;
          const transferAccount =
            txn.type === 'transfer' && txn.inflowAccountId
              ? await getAccount(db, userId, txn.inflowAccountId)
              : null;
          const category = txn.categoryId
            ? await getCategory(db, userId, txn.categoryId)
            : null;
          const sub = txn.subcategoryId
            ? await getSubcategory(db, userId, txn.subcategoryId)
            : null;
          const mode = txn.paymentModeId
            ? await getPaymentMode(db, userId, txn.paymentModeId)
            : null;
          const payee = txn.payeeId
            ? await getPayee(db, userId, txn.payeeId)
            : null;
          const allTags = await listTags(db, userId);
          const tagNameList = txn.tagIds
            .map((id) => allTags.find((t) => t.id === id)?.name)
            .filter((n): n is string => Boolean(n));

          if (cancelled) return;

          setTransaction(txn);
          setLinkedChildren(linkedChildRows);
          setLinkedOriginal(original);
          setAccountName(account?.name ?? null);
          setAccountIcon(account?.icon ?? null);
          setAccountType(account?.type ?? null);
          setTransferToName(transferAccount?.name ?? null);
          setTransferToIcon(transferAccount?.icon ?? null);
          setTransferToType(transferAccount?.type ?? null);
          setCategoryName(category?.name ?? null);
          setCategoryIcon(category?.icon ?? null);
          setSubcategoryName(sub?.name ?? null);
          setSubcategoryIcon(sub?.icon ?? null);
          setPaymentModeName(mode?.name ?? null);
          setPaymentModeIcon(mode?.icon ?? null);
          setPayeeName(payee?.name ?? null);
          setPayeeIcon(payee?.icon ?? null);
          setTagNames(tagNameList);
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
            setLoading(false);
          }
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [userId, transactionId]),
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
    loading,
    loadError,
  };
}
