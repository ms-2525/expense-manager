import {
  useFocusEffect,
  useLocalSearchParams,
  useNavigation,
  useRouter,
} from 'expo-router';
import { useCallback, useLayoutEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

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
  deleteTransaction,
  getTransaction,
  listAccounts,
  listAllSubcategories,
  listCashbackRates,
  listCategories,
  listPayees,
  listPaymentModes,
  listTags,
  openAppDatabase,
  updateTransaction,
  type Account,
  type CashbackRate,
  type Category,
  type Payee,
  type PaymentMode,
  type Subcategory,
  type Tag,
  type Transaction,
  type TransactionInput,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Screen } from '@/ui/components/Screen';
import { TransactionForm } from '@/ui/components/TransactionForm';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

function titleWithTxnId(base: string, displayId: string | null): string {
  return displayId ? `${base} (ID: ${displayId})` : base;
}

export default function EditTransactionScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useDataMode();

  const [txn, setTxn] = useState<Transaction | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [paymentModes, setPaymentModes] = useState<PaymentMode[]>([]);
  const [payees, setPayees] = useState<Payee[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [cashbackRates, setCashbackRates] = useState<CashbackRate[]>([]);
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [dateDisplayFormat, setDateDisplayFormat] =
    useState<DateDisplayFormat>(DEFAULT_DATE_DISPLAY_FORMAT);
  const [timeDisplayFormat, setTimeDisplayFormat] =
    useState<TimeDisplayFormat>(DEFAULT_TIME_DISPLAY_FORMAT);
  const [amountDisplayFormat, setAmountDisplayFormat] =
    useState<AmountDisplayFormat>(DEFAULT_AMOUNT_DISPLAY_FORMAT);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: titleWithTxnId('Edit transaction', txn?.displayId ?? null),
    });
  }, [navigation, txn?.displayId]);

  /**
   * Initial load: transaction + masters.
   * Return from gear: reload masters only (draft stays in TransactionForm state).
   * Never re-set loading after first successful paint so the form is not unmounted.
   */
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        if (!userId || !id) {
          if (!cancelled) {
            setLoadError('Missing transaction or profile.');
            setLoading(false);
          }
          return;
        }
        try {
          const db = await openAppDatabase();
          const [
            row,
            accts,
            cats,
            subs,
            modes,
            payeeList,
            tagList,
            rates,
            profile,
          ] = await Promise.all([
            getTransaction(db, userId, id),
            listAccounts(db, userId),
            listCategories(db, userId),
            listAllSubcategories(db, userId),
            listPaymentModes(db, userId),
            listPayees(db, userId),
            listTags(db, userId),
            listCashbackRates(db, userId),
            getUserProfile(db, userId),
          ]);
          if (!cancelled) {
            if (!row) {
              setLoadError('Transaction not found.');
              setTxn(null);
            } else {
              // Seed txn only once — do not overwrite after form has draft state.
              setTxn((prev) => prev ?? row);
              setAccounts(accts);
              setCategories(cats);
              setSubcategories(subs);
              setPaymentModes(modes);
              setPayees(payeeList);
              setTags(tagList);
              setCashbackRates(rates);
              if (profile) {
                setCurrencySymbol(profile.currencySymbol);
                setDateDisplayFormat(profile.dateDisplayFormat);
                setTimeDisplayFormat(profile.timeDisplayFormat);
                setAmountDisplayFormat(profile.amountDisplayFormat);
              }
              setLoadError(null);
            }
            setLoading(false);
          }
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
    }, [userId, id]),
  );

  async function handleSubmit(input: TransactionInput) {
    if (!userId || !id) return;
    setSaving(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      await updateTransaction(db, userId, id, input);
      // Leave without setSaving(false): re-render during stack pop races Fabric.
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save transaction.');
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!userId || !id) return;
    setDeleting(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      await deleteTransaction(db, userId, id);
      // Leave without dialog/loading setState during stack pop (Fabric race).
      router.back();
    } catch (e) {
      setConfirmDelete(false);
      setError(
        e instanceof Error ? e.message : 'Could not delete transaction.',
      );
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <Screen contentStyle={styles.screenFlush}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </Screen>
    );
  }

  if (loadError || !txn) {
    return (
      <Screen contentStyle={styles.screenFlush}>
        <View style={styles.center}>
          <Text style={styles.error}>{loadError ?? 'Not found.'}</Text>
        </View>
      </Screen>
    );
  }

  // Bottom inset owned by FormFooter so Cancel/Save sit centered in the shelf.
  return (
    <Screen edges={['left', 'right']} contentStyle={styles.screenFlush}>
      <TransactionForm
        initial={txn}
        accounts={accounts}
        categories={categories}
        subcategories={subcategories}
        paymentModes={paymentModes}
        payees={payees}
        tags={tags}
        cashbackRates={cashbackRates}
        submitLabel="Save"
        saving={saving}
        deleting={deleting}
        error={error}
        onClearError={() => setError(null)}
        currencySymbol={currencySymbol}
        dateDisplayFormat={dateDisplayFormat}
        timeDisplayFormat={timeDisplayFormat}
        amountDisplayFormat={amountDisplayFormat}
        onSubmit={handleSubmit}
        onCancel={() => router.back()}
        onDelete={() => setConfirmDelete(true)}
      />

      <WarningDialog
        visible={confirmDelete}
        title="Delete transaction?"
        message={`Delete ${txn.displayId}? Running balances will update. This cannot be undone.`}
        tone="danger"
        confirmLabel="Delete"
        confirmDestructive
        loading={deleting}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => void handleDelete()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  /** Form owns layout.screenHorizontalPadding L/R inset. */
  screenFlush: {
    paddingHorizontal: 0,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space[24],
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.moneyNegative,
    textAlign: 'center',
  },
});
