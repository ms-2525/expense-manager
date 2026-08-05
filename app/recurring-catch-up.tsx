/**
 * Full-screen catch-up modal (PRD §13.5 / ticket 10).
 * Native stack header (circular back) like SMS inbox / other detail screens.
 * Global card + SMS-style attached row actions per candidate.
 */

import {
  useFocusEffect,
  useLocalSearchParams,
  useNavigation,
  useRouter,
  type Href,
} from 'expo-router';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';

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
import {
  globalListAccountPresentation,
  globalListSignedAmountMinor,
} from '@/domain/transactions';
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
import { deferCatchUpPrompt } from '@/storage/local/recurringCatchUpPrompt';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { HeaderBackButton } from '@/ui/components/AppHeader';
import { Button } from '@/ui/components/Button';
import type { GlobalLedgerCardItem } from '@/ui/components/GlobalTransactionLedgerCard';
import { buildDaySections } from '@/ui/components/ledgerDaySections';
import { LedgerDaySectionList } from '@/ui/components/LedgerDaySectionList';
import { Screen } from '@/ui/components/Screen';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { CatchUpCandidateRow } from '@/ui/recurring/CatchUpCandidateRow';
import {
  colors,
  fonts,
  fontSize,
  space,
} from '@/ui/theme/tokens';

/** Catch-up row: candidate + global card fields + list day key. */
type CatchUpLine = CatchUpCandidate &
  GlobalLedgerCardItem & {
    id: string;
    transactionDate: string;
    deltaMinor: number;
  };

function accountMeta(
  account: Account | null | undefined,
): { name: string; icon: string | null; type: string | null } | null {
  if (!account) return null;
  return {
    name: account.name,
    icon: account.icon,
    type: account.type,
  };
}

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
    const amountMinor = globalListSignedAmountMinor(c);
    const accountsPres = globalListAccountPresentation(
      c.type,
      c.outflowAccountId,
      c.inflowAccountId,
      accountMeta(
        c.outflowAccountId ? accMap.get(c.outflowAccountId) : null,
      ),
      accountMeta(c.inflowAccountId ? accMap.get(c.inflowAccountId) : null),
    );
    const cat = c.categoryId ? catMap.get(c.categoryId) : null;
    const sub = c.subcategoryId ? subMap.get(c.subcategoryId) : null;
    const mode = c.paymentModeId ? modeMap.get(c.paymentModeId) : null;
    const payee = c.payeeId ? payeeMap.get(c.payeeId) : null;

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
      // Recurring source marker — same icon language as posted recurring txns.
      status: 'recurring' as const,
      ...accountsPres,
    };
  });
}

function CatchUpHeaderTitle({ subtitle }: { subtitle: string }) {
  return (
    <View style={headerTitleStyles.wrap}>
      <Text
        style={headerTitleStyles.title}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
        ellipsizeMode="tail"
      >
        Recurring catch-up
      </Text>
      {subtitle ? (
        <Text
          style={headerTitleStyles.subtitle}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          ellipsizeMode="tail"
        >
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

const headerTitleStyles = StyleSheet.create({
  wrap: {
    minWidth: 0,
    width: '100%',
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginTop: 1,
  },
});

export default function RecurringCatchUpScreen() {
  const router = useRouter();
  const navigation = useNavigation();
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

  const leaveModal = useCallback(() => {
    // Back / leave defers unresolved rows (no Accept or Cancel writes).
    // Persist fingerprint so app reload does not re-open the same list.
    void deferCatchUpPrompt(candidates);
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)' as Href);
  }, [router, candidates]);

  const headerSubtitle = useMemo(() => {
    if (loading) return 'Loading…';
    if (candidates.length === 0) return 'All caught up';
    if (candidates.length === 1) return '1 pending item · scheduled dates';
    return `${candidates.length} pending items · scheduled dates`;
  }, [loading, candidates.length]);

  useLayoutEffect(() => {
    navigation.setOptions({
      // Always show circular back (modal may not set canGoBack on some platforms).
      headerLeft: () => (
        <HeaderBackButton
          onPress={leaveModal}
          accessibilityLabel="Go back"
        />
      ),
      headerTitle: () => <CatchUpHeaderTitle subtitle={headerSubtitle} />,
    });
  }, [navigation, leaveModal, headerSubtitle]);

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

  // Native stack owns top safe area + circular back (same as SMS inbox / ledger).
  return (
    <Screen edges={['bottom', 'left', 'right']}>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : candidates.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyTitle}>Nothing pending</Text>
          <Text style={styles.emptyBody}>
            Go back to return. Unresolved items are only deferred when you leave
            with rows still listed.
          </Text>
          <View style={styles.emptyCtaWrap}>
            <Button
              label="Go back"
              onPress={leaveModal}
              style={styles.emptyCta}
            />
          </View>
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
            Back defers remaining items — no writes until Accept or Cancel.
          </Text>

          <LedgerDaySectionList
            sections={sections}
            keyExtractor={(item) => item.id}
            bleedHorizontal
            currencySymbol={currencySymbol}
            amountDisplayFormat={amountFormat}
            dayTotalsDensity="typeCounts"
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <CatchUpCandidateRow
                item={item}
                currencySymbol={currencySymbol}
                amountDisplayFormat={amountFormat}
                disabled={busyKey != null || batchBusy}
                acceptBusy={busyKey === item.key}
                onAccept={() => void handleAccept(item)}
                onEdit={() => handleEdit(item)}
                onCancel={() => void handleCancel(item)}
              />
            )}
          />
        </>
      )}

      {noticeDialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Screen already applies the global 12px L/R inset for batch/hint.
  // List uses bleedHorizontal + CatchUpCandidateRow shell for the same 12px.
  batchRow: {
    flexDirection: 'row',
    gap: space[10],
    marginBottom: space[6],
  },
  batchBtn: { flex: 1 },
  deferHint: {
    marginBottom: space[10],
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  listContent: {
    paddingBottom: space[40],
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
    textAlign: 'center',
    marginBottom: space[8],
  },
  emptyBody: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: space[16],
  },
  /** Stretch wrap so Button (pill width 100%) centers under the copy. */
  emptyCtaWrap: {
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  emptyCta: { minWidth: 160 },
});
