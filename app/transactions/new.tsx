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
  createTransaction,
  listAccounts,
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
  type TransactionInput,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Screen } from '@/ui/components/Screen';
import { TransactionForm } from '@/ui/components/TransactionForm';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

function titleWithTxnId(base: string, displayId: string | null): string {
  return displayId ? `${base} (ID: ${displayId})` : base;
}

export default function NewTransactionScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { accountId } = useLocalSearchParams<{ accountId?: string }>();
  const { userId } = useDataMode();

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
  const [nextDisplayId, setNextDisplayId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: titleWithTxnId('New transaction', nextDisplayId),
    });
  }, [navigation, nextDisplayId]);

  /**
   * Reload masters on focus (gear → Settings → Back) without remounting the form
   * or wiping draft state. After first paint, never flip loading back to true.
   */
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        if (!userId) {
          if (!cancelled) {
            setLoadError('Profile not ready.');
            setLoading(false);
          }
          return;
        }
        try {
          const db = await openAppDatabase();
          const [
            accts,
            cats,
            subs,
            modes,
            payeeList,
            tagList,
            rates,
            profile,
            upcomingId,
          ] = await Promise.all([
            listAccounts(db, userId),
            listCategories(db, userId),
            listAllSubcategories(db, userId),
            listPaymentModes(db, userId),
            listPayees(db, userId),
            listTags(db, userId),
            listCashbackRates(db, userId),
            getUserProfile(db, userId),
            peekNextDisplayTxnId(db, userId),
          ]);
          if (!cancelled) {
            setAccounts(accts);
            setCategories(cats);
            setSubcategories(subs);
            setPaymentModes(modes);
            setPayees(payeeList);
            setTags(tagList);
            setCashbackRates(rates);
            setNextDisplayId(upcomingId);
            if (profile) {
              setCurrencySymbol(profile.currencySymbol);
              setDateDisplayFormat(profile.dateDisplayFormat);
              setTimeDisplayFormat(profile.timeDisplayFormat);
              setAmountDisplayFormat(profile.amountDisplayFormat);
            }
            setLoadError(null);
            setLoading(false);
          }
        } catch (e) {
          if (!cancelled) {
            // Keep form up if we already had masters; only block first paint.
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
    }, [userId]),
  );

  async function handleSubmit(input: TransactionInput) {
    if (!userId) return;
    setSaving(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      await createTransaction(db, userId, input);
      // Leave without setSaving(false): re-render during stack pop races Fabric.
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save transaction.');
      setSaving(false);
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

  if (loadError && accounts.length === 0) {
    return (
      <Screen contentStyle={styles.screenFlush}>
        <View style={styles.center}>
          <Text style={styles.error}>{loadError}</Text>
        </View>
      </Screen>
    );
  }

  // Bottom inset owned by FormFooter so Cancel/Save sit centered in the shelf.
  return (
    <Screen edges={['left', 'right']} contentStyle={styles.screenFlush}>
      <TransactionForm
        defaultAccountId={accountId ?? null}
        accounts={accounts}
        categories={categories}
        subcategories={subcategories}
        paymentModes={paymentModes}
        payees={payees}
        tags={tags}
        cashbackRates={cashbackRates}
        submitLabel="Save"
        saving={saving}
        error={error}
        onClearError={() => setError(null)}
        currencySymbol={currencySymbol}
        dateDisplayFormat={dateDisplayFormat}
        timeDisplayFormat={timeDisplayFormat}
        amountDisplayFormat={amountDisplayFormat}
        onSubmit={handleSubmit}
        onCancel={() => router.back()}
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
