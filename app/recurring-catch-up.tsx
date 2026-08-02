/**
 * Full-screen catch-up modal (PRD §13.5 / ticket 10).
 * Global Transactions chrome; Accept / Edit / Cancel per row; batch + Close.
 */

import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  totalsByIsoDate,
  type AmountDisplayFormat,
} from '@/domain/money';
import type { CatchUpCandidate } from '@/domain/recurring';
import { transactionPrimaryAmountMinor } from '@/domain/transactions';
import {
  acceptRecurringCandidate,
  cancelRecurringCandidate,
  isFreemiumLimitError,
  listAccounts,
  listCatchUpCandidates,
  listCategories,
  listPayees,
  listPaymentModes,
  listAllSubcategories,
  openAppDatabase,
  type Account,
  type Category,
  type Payee,
  type PaymentMode,
  type Subcategory,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Button } from '@/ui/components/Button';
import { buildDaySections } from '@/ui/components/ledgerDaySections';
import { LedgerDaySectionList } from '@/ui/components/LedgerDaySectionList';
import { Screen } from '@/ui/components/Screen';
import { TransactionLedgerCard } from '@/ui/components/TransactionLedgerCard';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import {
  colors,
  fonts,
  fontSize,
  layout,
  radii,
  space,
} from '@/ui/theme/tokens';

type CatchUpLine = CatchUpCandidate & {
  id: string;
  transactionDate: string;
  deltaMinor: number;
  amountMinor: number;
  categoryName: string | null;
  subcategoryName: string | null;
  categoryIcon: string | null;
  subcategoryIcon: string | null;
  paymentModeName: string | null;
  payeeName: string | null;
  accountLabel: string | null;
  accountIcon: string | null;
  accountType: string | null;
  accountToLabel: string | null;
  accountToIcon: string | null;
  accountToType: string | null;
};

function enrichCandidates(
  candidates: CatchUpCandidate[],
  accounts: Account[],
  categories: Category[],
  subcategories: Subcategory[],
  modes: PaymentMode[],
  payees: Payee[],
): CatchUpLine[] {
  const accMap = new Map(accounts.map((a) => [a.id, a]));
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const subMap = new Map(subcategories.map((s) => [s.id, s]));
  const modeMap = new Map(modes.map((m) => [m.id, m]));
  const payeeMap = new Map(payees.map((p) => [p.id, p]));

  return candidates.map((c) => {
    const amountMinor = transactionPrimaryAmountMinor(c);
    const outflow = c.outflowAccountId
      ? accMap.get(c.outflowAccountId)
      : null;
    const inflow = c.inflowAccountId ? accMap.get(c.inflowAccountId) : null;
    const cat = c.categoryId ? catMap.get(c.categoryId) : null;
    const sub = c.subcategoryId ? subMap.get(c.subcategoryId) : null;
    const mode = c.paymentModeId ? modeMap.get(c.paymentModeId) : null;
    const payee = c.payeeId ? payeeMap.get(c.payeeId) : null;

    let accountLabel: string | null = null;
    let accountIcon: string | null = null;
    let accountType: string | null = null;
    let accountToLabel: string | null = null;
    let accountToIcon: string | null = null;
    let accountToType: string | null = null;

    if (c.type === 'transfer') {
      accountLabel = outflow?.name ?? 'From';
      accountIcon = outflow?.icon ?? null;
      accountType = outflow?.type ?? null;
      accountToLabel = inflow?.name ?? 'To';
      accountToIcon = inflow?.icon ?? null;
      accountToType = inflow?.type ?? null;
    } else if (c.type === 'income') {
      accountLabel = inflow?.name ?? null;
      accountIcon = inflow?.icon ?? null;
      accountType = inflow?.type ?? null;
    } else {
      accountLabel = outflow?.name ?? null;
      accountIcon = outflow?.icon ?? null;
      accountType = outflow?.type ?? null;
    }

    return {
      ...c,
      id: c.key,
      transactionDate: c.scheduledDate,
      deltaMinor: amountMinor,
      amountMinor,
      categoryName: cat?.name ?? null,
      subcategoryName: sub?.name ?? null,
      categoryIcon: cat?.icon ?? null,
      subcategoryIcon: sub?.icon ?? null,
      paymentModeName: mode?.name ?? null,
      payeeName: payee?.name ?? null,
      accountLabel,
      accountIcon,
      accountType,
      accountToLabel,
      accountToIcon,
      accountToType,
    };
  });
}

export default function RecurringCatchUpScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { userId } = useDataMode();
  const { showError, showNotice, noticeDialog } = useNoticeDialog();
  const { editKey } = useLocalSearchParams<{ editKey?: string }>();

  const [candidates, setCandidates] = useState<CatchUpCandidate[]>([]);
  const [lines, setLines] = useState<CatchUpLine[]>([]);
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [amountFormat, setAmountFormat] = useState<AmountDisplayFormat>(
    DEFAULT_AMOUNT_DISPLAY_FORMAT,
  );
  const [dateFormat, setDateFormat] = useState<DateDisplayFormat>(
    DEFAULT_DATE_DISPLAY_FORMAT,
  );
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [batchBusy, setBatchBusy] = useState(false);
  const acceptedCountRef = useRef(0);
  const hydratedEditRef = useRef(false);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const db = await openAppDatabase();
      const [profile, list, accounts, categories, subs, modes, payees] =
        await Promise.all([
          getUserProfile(db, userId),
          listCatchUpCandidates(db, userId),
          listAccounts(db, userId),
          listCategories(db, userId, { allAccounts: true }),
          listAllSubcategories(db, userId, { allAccounts: true }),
          listPaymentModes(db, userId, { allAccounts: true }),
          listPayees(db, userId, { allAccounts: true }),
        ]);
      if (profile) {
        setCurrencySymbol(profile.currencySymbol);
        setAmountFormat(profile.amountDisplayFormat);
        setDateFormat(profile.dateDisplayFormat);
      }
      setCandidates(list);
      setLines(
        enrichCandidates(list, accounts, categories, subs, modes, payees),
      );
    } catch (e) {
      showError('Catch-up failed', e, 'Could not load pending items.');
    } finally {
      setLoading(false);
    }
  }, [userId, showError]);

  useFocusEffect(
    useCallback(() => {
      // Return from Edit→Save: parent reloads remaining candidates.
      void load();
    }, [load]),
  );

  // Optional deep-link editKey after return — clear param noise
  useFocusEffect(
    useCallback(() => {
      if (editKey && !hydratedEditRef.current) {
        hydratedEditRef.current = true;
      }
    }, [editKey]),
  );

  const dayTotals = useMemo(() => totalsByIsoDate(lines), [lines]);
  const sections = useMemo(
    () => buildDaySections(lines, dayTotals, dateFormat),
    [lines, dayTotals, dateFormat],
  );

  function remainingForTemplate(
    templateId: string,
    excludeKey: string,
  ): string[] {
    return candidates
      .filter((c) => c.templateId === templateId && c.key !== excludeKey)
      .map((c) => c.scheduledDate);
  }

  function removeLocal(key: string) {
    setCandidates((prev) => prev.filter((c) => c.key !== key));
    setLines((prev) => prev.filter((c) => c.key !== key));
  }

  async function handleAccept(line: CatchUpLine) {
    if (!userId || busyKey || batchBusy) return;
    setBusyKey(line.key);
    try {
      const db = await openAppDatabase();
      await acceptRecurringCandidate(
        db,
        userId,
        line,
        remainingForTemplate(line.templateId, line.key),
      );
      acceptedCountRef.current += 1;
      removeLocal(line.key);
    } catch (e) {
      if (isFreemiumLimitError(e)) {
        showNotice('Subscribe to continue', e.message);
      } else {
        showError('Accept failed', e);
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function handleCancel(line: CatchUpLine) {
    if (!userId || busyKey || batchBusy) return;
    setBusyKey(line.key);
    try {
      const db = await openAppDatabase();
      await cancelRecurringCandidate(
        db,
        userId,
        line,
        remainingForTemplate(line.templateId, line.key),
      );
      removeLocal(line.key);
    } catch (e) {
      showError('Cancel failed', e);
    } finally {
      setBusyKey(null);
    }
  }

  function handleEdit(line: CatchUpLine) {
    router.push({
      pathname: '/transactions/new',
      params: {
        recurringCatchUp: line.key,
        recurringTemplateId: line.templateId,
        recurringDate: line.scheduledDate,
      },
    } as Href);
  }

  async function handleAcceptAll() {
    if (!userId || batchBusy || candidates.length === 0) return;
    setBatchBusy(true);
    try {
      const db = await openAppDatabase();
      // Chronological for stable cursor advances.
      const ordered = [...candidates].sort((a, b) =>
        a.scheduledDate < b.scheduledDate
          ? -1
          : a.scheduledDate > b.scheduledDate
            ? 1
            : 0,
      );
      let remaining = [...ordered];
      for (const c of ordered) {
        const rest = remaining
          .filter((x) => x.key !== c.key && x.templateId === c.templateId)
          .map((x) => x.scheduledDate);
        try {
          await acceptRecurringCandidate(db, userId, c, rest);
          acceptedCountRef.current += 1;
          remaining = remaining.filter((x) => x.key !== c.key);
          removeLocal(c.key);
        } catch (e) {
          if (isFreemiumLimitError(e)) {
            showNotice('Subscribe to continue', e.message);
            break;
          }
          showError('Accept all stopped', e);
          break;
        }
      }
    } finally {
      setBatchBusy(false);
    }
  }

  async function handleCancelAll() {
    if (!userId || batchBusy || candidates.length === 0) return;
    setBatchBusy(true);
    try {
      const db = await openAppDatabase();
      const ordered = [...candidates].sort((a, b) =>
        a.scheduledDate < b.scheduledDate
          ? -1
          : a.scheduledDate > b.scheduledDate
            ? 1
            : 0,
      );
      let remaining = [...ordered];
      for (const c of ordered) {
        const rest = remaining
          .filter((x) => x.key !== c.key && x.templateId === c.templateId)
          .map((x) => x.scheduledDate);
        await cancelRecurringCandidate(db, userId, c, rest);
        remaining = remaining.filter((x) => x.key !== c.key);
        removeLocal(c.key);
      }
    } catch (e) {
      showError('Cancel all failed', e);
    } finally {
      setBatchBusy(false);
    }
  }

  function leaveModal() {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)' as Href);
  }

  function handleClose() {
    // Close / Later = defer unresolved (no writes for remaining rows).
    leaveModal();
  }

  // After Accept cleared the list, optional summary then leave.
  useFocusEffect(
    useCallback(() => {
      if (loading) return;
      if (candidates.length > 0) return;
      const n = acceptedCountRef.current;
      if (n > 0) {
        showNotice(
          'Recurring',
          n === 1
            ? 'Created 1 recurring transaction.'
            : `Created ${n} recurring transactions.`,
        );
        acceptedCountRef.current = 0;
      }
    }, [loading, candidates.length, showNotice]),
  );

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 8) }]}>
        <View style={styles.headerText}>
          <Text style={styles.title}>Recurring catch-up</Text>
          <Text style={styles.subtitle}>
            {loading
              ? 'Loading…'
              : candidates.length === 0
                ? 'All caught up'
                : candidates.length === 1
                  ? '1 pending item · scheduled dates'
                  : `${candidates.length} pending items · scheduled dates`}
          </Text>
        </View>
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel="Close later"
          onPress={handleClose}
          style={styles.closeBtn}
        >
          <Ionicons name="close" size={22} color={colors.textSoft} />
        </AppPressable>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : candidates.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyTitle}>Nothing pending</Text>
          <Text style={styles.emptyBody}>
            Close to return. Unresolved items are only deferred when you leave
            with rows still listed.
          </Text>
          <Button label="Close" onPress={handleClose} style={styles.emptyCta} />
        </View>
      ) : (
        <>
          <View style={styles.batchRow}>
            <Button
              label="Accept all"
              variant="success"
              disabled={batchBusy || busyKey != null}
              loading={batchBusy}
              onPress={() => void handleAcceptAll()}
              style={styles.batchBtn}
            />
            <Button
              label="Cancel all"
              variant="warning"
              disabled={batchBusy || busyKey != null}
              onPress={() => void handleCancelAll()}
              style={styles.batchBtn}
            />
          </View>
          <Text style={styles.deferHint}>
            Close defers remaining items — no writes until Accept or Cancel.
          </Text>

          <LedgerDaySectionList
            sections={sections}
            keyExtractor={(item) => item.id}
            currencySymbol={currencySymbol}
            amountDisplayFormat={amountFormat}
            dayTotalsDensity="typeCounts"
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <View style={styles.cardWrap}>
                {item.templateName ? (
                  <Text style={styles.templateTag} numberOfLines={1}>
                    {item.templateName}
                  </Text>
                ) : null}
                <TransactionLedgerCard
                  line={item}
                  amountMinor={item.amountMinor}
                  currencySymbol={currencySymbol}
                  amountDisplayFormat={amountFormat}
                  showRunningBalance={false}
                  accountLabel={item.accountLabel}
                  accountIcon={item.accountIcon}
                  accountType={item.accountType}
                  accountToLabel={item.accountToLabel}
                  accountToIcon={item.accountToIcon}
                  accountToType={item.accountToType}
                  onPress={() => handleEdit(item)}
                />
                <View style={styles.actions}>
                  <AppPressable
                    accessibilityRole="button"
                    accessibilityLabel="Accept"
                    disabled={busyKey != null || batchBusy}
                    onPress={() => void handleAccept(item)}
                    style={({ pressed }) => [
                      styles.actionBtn,
                      styles.acceptBtn,
                      pressed && styles.actionPressed,
                    ]}
                  >
                    <Text style={styles.acceptLabel}>
                      {busyKey === item.key ? '…' : 'Accept'}
                    </Text>
                  </AppPressable>
                  <AppPressable
                    accessibilityRole="button"
                    accessibilityLabel="Edit"
                    disabled={busyKey != null || batchBusy}
                    onPress={() => handleEdit(item)}
                    style={({ pressed }) => [
                      styles.actionBtn,
                      styles.editBtn,
                      pressed && styles.actionPressed,
                    ]}
                  >
                    <Text style={styles.editLabel}>Edit</Text>
                  </AppPressable>
                  <AppPressable
                    accessibilityRole="button"
                    accessibilityLabel="Cancel occurrence"
                    disabled={busyKey != null || batchBusy}
                    onPress={() => void handleCancel(item)}
                    style={({ pressed }) => [
                      styles.actionBtn,
                      styles.cancelBtn,
                      pressed && styles.actionPressed,
                    ]}
                  >
                    <Text style={styles.cancelLabel}>Cancel</Text>
                  </AppPressable>
                </View>
              </View>
            )}
          />
        </>
      )}

      {noticeDialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingBottom: space[10],
    gap: space[12],
  },
  headerText: { flex: 1 },
  title: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
  },
  subtitle: {
    marginTop: 4,
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
  },
  batchRow: {
    flexDirection: 'row',
    gap: space[10],
    paddingHorizontal: layout.screenHorizontalPadding,
    marginBottom: space[6],
  },
  batchBtn: { flex: 1 },
  deferHint: {
    paddingHorizontal: layout.screenHorizontalPadding,
    marginBottom: space[10],
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  listContent: {
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingBottom: space[40],
  },
  cardWrap: {
    marginBottom: space[14],
  },
  templateTag: {
    marginBottom: space[6],
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.accentPurple,
  },
  actions: {
    flexDirection: 'row',
    gap: space[8],
    marginTop: space[8],
  },
  actionBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: space[10],
    borderRadius: radii.sm,
    borderWidth: 1,
  },
  actionPressed: { opacity: 0.85 },
  acceptBtn: {
    backgroundColor: colors.btnSuccessBg,
    borderColor: colors.btnSuccessBorder,
  },
  acceptLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.btnSuccessLabel,
  },
  editBtn: {
    backgroundColor: colors.primarySoft,
    borderColor: 'rgba(28, 108, 255, 0.35)',
  },
  editLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.primaryBright,
  },
  cancelBtn: {
    backgroundColor: colors.btnWarningBg,
    borderColor: colors.btnWarningBorder,
  },
  cancelLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.btnWarningLabel,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space[24],
  },
  emptyTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    color: colors.textPrimary,
    marginBottom: space[8],
  },
  emptyBody: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: space[16],
  },
  emptyCta: { minWidth: 160 },
});
