import { useFocusEffect, useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  SMS_INBOX_PARSE_FILTERS_OFF,
  filterSmsInboxCandidatesByParse,
  matchesAccountInboxScope,
  smsInboxSearchHaystack,
  withPossibleDuplicateFlags,
  type SmsInboxParseFilters,
} from '@/domain/sms';
import type { SmsAccountChip, SmsCandidate } from '@/domain/sms';
import { totalsByIsoDate } from '@/domain/money';
import { openSmsSystemSettings } from '@/capture';
import { EmptyState } from '@/ui/components/EmptyState';
import { buildDaySections } from '@/ui/components/ledgerDaySections';
import { LedgerDaySectionList, LedgerDaySectionListEmpty } from '@/ui/components/LedgerDaySectionList';
import { SearchQueryField } from '@/ui/components/SearchQueryField';
import { manageListStyles } from '@/ui/components/manageListStyles';
import { Screen } from '@/ui/components/Screen';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { MANAGE_LIST_NO_MATCHES } from '@/ui/masters/ManageListEmpty';
import { useManageListSearch } from '@/ui/masters/useManageListSearch';
import { SheetEnterShell } from '@/ui/navigation/SheetEnterShell';
import { useEnterTransitionReady } from '@/ui/navigation/useEnterTransitionReady';
import { SmsCancelAllDialog } from '@/ui/sms/SmsCancelAllDialog';
import { SmsInboxHeaderActions } from '@/ui/sms/SmsInboxHeaderActions';
import { SmsInboxCandidateRow } from '@/ui/sms/SmsInboxCandidateRow';
import { SmsInboxHeaderTitle } from '@/ui/sms/SmsInboxHeaderTitle';
import { SmsInboxParseFilterRow } from '@/ui/sms/SmsInboxParseFilterRow';
import { SmsRescanChooserDialog } from '@/ui/sms/SmsRescanChooserDialog';
import { SmsSyncErrorBanner } from '@/ui/sms/SmsSyncErrorBanner';
import { useSms } from '@/ui/sms/SmsProvider';
import { useSmsRescan } from '@/ui/sms/useSmsRescan';
import {
  resolveSmsInboxEmptyKind,
  smsInboxEmptyChrome,
  type SmsInboxEmptyChrome,
} from '@/ui/sms/smsInboxEmptyPaint';
import { smsHelperText } from '@/ui/sms/smsHelperStyles';
import { colors, layout, space } from '@/ui/theme/tokens';

function SmsInboxEmptyState({
  chrome,
  onAction,
}: {
  chrome: SmsInboxEmptyChrome;
  onAction: () => void;
}) {
  return (
    <EmptyState
      icon={chrome.icon}
      title={chrome.title}
      body={chrome.body}
      actionLabel={chrome.actionLabel ?? undefined}
      onAction={chrome.action ? onAction : undefined}
    />
  );
}

const EMPTY_SMS_ACCOUNTS: readonly SmsAccountChip[] = [];

type SmsInboxLine = SmsCandidate & {
  id: string;
  deltaMinor: number;
  type: 'expense' | 'income';
};

function toInboxLine(candidate: SmsCandidate): SmsInboxLine {
  const amount = candidate.amountMinor ?? 0;
  return {
    ...candidate,
    id: candidate.fingerprint,
    type: candidate.typeGuess,
    deltaMinor:
      candidate.amountMinor == null
        ? 0
        : candidate.typeGuess === 'income'
          ? amount
          : -amount,
  };
}

function sortCandidatesNewestFirst(items: readonly SmsCandidate[]): SmsCandidate[] {
  return [...items].sort((a, b) => {
    if (a.transactionDate !== b.transactionDate) {
      return a.transactionDate < b.transactionDate ? 1 : -1;
    }
    return a.receivedAt < b.receivedAt ? 1 : -1;
  });
}

function useSmsInboxContentReady(
  enterReady: boolean,
  permissionStatus: 'unavailable' | 'unknown' | 'granted' | 'denied',
): boolean {
  const hasSettledRef = useRef(false);
  const [contentReady, setContentReady] = useState(false);

  useEffect(() => {
    if (!enterReady) {
      setContentReady(false);
      return;
    }
    if (hasSettledRef.current) {
      setContentReady(true);
      return;
    }
    // Only gate on permission settle — catch-up sync must not look like
    // "Checking SMS permission" for a minute on large inboxes.
    if (permissionStatus === 'unknown') return;
    hasSettledRef.current = true;
    setContentReady(true);
  }, [enterReady, permissionStatus]);

  return contentReady;
}

export default function SmsInboxScreen() {
  const enterReady = useEnterTransitionReady();
  const navigation = useNavigation();
  const router = useRouter();
  const { accountId } = useLocalSearchParams<{ accountId?: string }>();
  const [cancelAllVisible, setCancelAllVisible] = useState(false);
  const [cancelAllBusy, setCancelAllBusy] = useState(false);
  const [parseFilters, setParseFilters] = useState<SmsInboxParseFilters>(
    SMS_INBOX_PARSE_FILTERS_OFF,
  );

  const {
    featureAvailable,
    permissionStatus,
    prepareSmsEntry,
    candidates,
    parseContext,
    currencySymbol,
    amountDisplayFormat,
    dateDisplayFormat,
    timeDisplayFormat,
    syncing,
    syncError,
    parsingEnabled,
    refreshCatchUp,
    cancelCandidate,
    cancelScopedCandidates,
    navigateToAdd,
    pendingCount,
  } = useSms();
  const rescan = useSmsRescan();

  useFocusEffect(
    useCallback(() => {
      if (!enterReady) return;
      prepareSmsEntry();
    }, [enterReady, prepareSmsEntry]),
  );

  const scopedCandidates = useMemo(() => {
    const sorted = sortCandidatesNewestFirst(candidates);
    const scoped =
      !accountId || !parseContext
        ? sorted
        : sorted.filter((c) =>
            matchesAccountInboxScope(
              c.accountMatch,
              accountId,
              parseContext.accountKeywordCounts[accountId] ?? 0,
            ),
          );
    // Recompute dup flag from current ledger + optional account doorway id
    // (parse-time flag can be stale; account scope needs inboxAccountId).
    if (!parseContext) return scoped;
    return withPossibleDuplicateFlags(
      scoped,
      parseContext.ledgerDuplicates,
      accountId,
    );
  }, [candidates, accountId, parseContext]);

  const accounts = parseContext?.accounts ?? EMPTY_SMS_ACCOUNTS;
  const parseFilteredCandidates = useMemo(
    () => filterSmsInboxCandidatesByParse(scopedCandidates, parseFilters),
    [scopedCandidates, parseFilters],
  );
  const getHaystack = useCallback(
    (candidate: SmsCandidate) => smsInboxSearchHaystack(candidate, accounts),
    [accounts],
  );
  const {
    searchOpen,
    searchQuery,
    setSearchQuery,
    visibleRows,
    toggleSearch,
    closeSearch,
  } = useManageListSearch(parseFilteredCandidates, getHaystack);

  const contentReady = useSmsInboxContentReady(enterReady, permissionStatus);

  const lines = useMemo(
    () => visibleRows.map(toInboxLine),
    [visibleRows],
  );

  const dayTotals = useMemo(() => totalsByIsoDate(lines), [lines]);
  const sections = useMemo(
    () => buildDaySections(lines, dayTotals, dateDisplayFormat),
    [lines, dayTotals, dateDisplayFormat],
  );

  const scopeName = useMemo(() => {
    if (!accountId) return 'All candidates';
    const account = parseContext?.accounts.find((a) => a.accountId === accountId);
    return account?.accountName ?? 'Account';
  }, [accountId, parseContext]);

  const showList = permissionStatus === 'granted' && parsingEnabled;
  const pending = pendingCount(accountId);

  const subtitle = useMemo(() => {
    const pendingLabel = pending === 1 ? '1 pending' : `${pending} pending`;
    const scopeHint = accountId ? scopeName : 'all candidates';
    return `${pendingLabel} · ${scopeHint}`;
  }, [pending, scopeName, accountId]);

  const openCancelAllDialog = useCallback(() => {
    if (pending === 0) return;
    setCancelAllVisible(true);
  }, [pending]);

  const closeCancelAllDialog = useCallback(() => {
    if (cancelAllBusy) return;
    setCancelAllVisible(false);
  }, [cancelAllBusy]);

  const confirmCancelAll = useCallback(async () => {
    if (cancelAllBusy || pending === 0) return;
    setCancelAllBusy(true);
    try {
      await cancelScopedCandidates(accountId);
      setCancelAllVisible(false);
    } finally {
      setCancelAllBusy(false);
    }
  }, [cancelAllBusy, pending, cancelScopedCandidates, accountId]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerTitle: () => (
        <SmsInboxHeaderTitle subtitle={contentReady ? subtitle : ''} />
      ),
      headerRight: () =>
        contentReady ? (
          <SmsInboxHeaderActions
            pending={pending}
            onCancelAll={openCancelAllDialog}
            onRefresh={rescan.openChooser}
            refreshDisabled={rescan.rescanDisabled}
            onSearch={showList ? toggleSearch : undefined}
            searchActive={searchOpen}
            router={router}
          />
        ) : null,
    });
  }, [
    navigation,
    contentReady,
    subtitle,
    pending,
    openCancelAllDialog,
    rescan.openChooser,
    rescan.rescanDisabled,
    toggleSearch,
    searchOpen,
    showList,
    router,
  ]);

  const handleCancel = useCallback(
    (fingerprint: string) => void cancelCandidate(fingerprint),
    [cancelCandidate],
  );

  const handleAdd = useCallback(
    (fingerprint: string) => navigateToAdd(fingerprint, { accountId }),
    [navigateToAdd, accountId],
  );

  const handleAddTransfer = useCallback(
    (fingerprint: string) =>
      navigateToAdd(fingerprint, { accountId, transfer: true }),
    [navigateToAdd, accountId],
  );

  const listHeader = useMemo(() => <SmsSyncErrorBanner />, []);

  const emptyChrome = smsInboxEmptyChrome(
    resolveSmsInboxEmptyKind({
      permissionStatus,
      parsingEnabled,
      syncing,
      syncError,
    }),
  );

  const handleEmptyAction = useCallback(() => {
    if (emptyChrome.action === 'scan') {
      rescan.openChooser();
      return;
    }
    if (emptyChrome.action === 'retry') {
      void refreshCatchUp();
      return;
    }
    if (emptyChrome.action === 'openSettings') {
      openSmsSystemSettings();
    }
  }, [emptyChrome.action, rescan.openChooser, refreshCatchUp]);

  const listHeaderWithTip = (
    <>
      {listHeader}
      <View style={styles.parseFilterSlot}>
        <SmsInboxParseFilterRow
          filters={parseFilters}
          matchCount={visibleRows.length}
          amountDisplayFormat={amountDisplayFormat}
          onChange={setParseFilters}
        />
      </View>
      {searchOpen ? (
        <View style={styles.searchSlot}>
          <SearchQueryField
            value={searchQuery}
            onChangeText={setSearchQuery}
            onClose={closeSearch}
          />
        </View>
      ) : null}
      <Text style={styles.transferTip} accessibilityRole="text">
        Long-press Add for transfer
      </Text>
    </>
  );

  const showAccountLabel = !accountId;

  if (!featureAvailable) {
    return null;
  }

  if (!enterReady) {
    return (
      <Screen edges={['bottom', 'left', 'right']}>
        <SheetEnterShell />
      </Screen>
    );
  }

  if (!contentReady) {
    return (
      <Screen edges={['bottom', 'left', 'right']}>
        <View style={styles.loadingShell}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['bottom', 'left', 'right']}>
      {showList ? (
        <LedgerDaySectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          bleedHorizontal
          currencySymbol={currencySymbol}
          amountDisplayFormat={amountDisplayFormat}
          ListHeaderComponent={
            <View style={styles.listHeaderBleed}>{listHeaderWithTip}</View>
          }
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: layout.screenBottomPadding },
          ]}
          ListEmptyComponent={
            <LedgerDaySectionListEmpty>
              {scopedCandidates.length > 0 && visibleRows.length === 0 ? (
                <Text style={manageListStyles.empty}>
                  {MANAGE_LIST_NO_MATCHES}
                </Text>
              ) : (
                <SmsInboxEmptyState
                  chrome={emptyChrome}
                  onAction={handleEmptyAction}
                />
              )}
            </LedgerDaySectionListEmpty>
          }
          renderItem={({ item }) => (
            <SmsInboxCandidateRow
              candidate={item}
              accounts={accounts}
              currencySymbol={currencySymbol}
              amountDisplayFormat={amountDisplayFormat}
              dateDisplayFormat={dateDisplayFormat}
              timeDisplayFormat={timeDisplayFormat}
              showAccountLabel={showAccountLabel}
              onCancel={handleCancel}
              onAdd={handleAdd}
              onAddTransfer={handleAddTransfer}
            />
          )}
        />
      ) : (
        <View style={styles.fallback}>
          <View style={styles.listHeader}>{listHeader}</View>
          {/* Screen already applies 12px L/R — do not wrap in
              LedgerDaySectionListEmpty (that inset is for bleed lists only). */}
          <SmsInboxEmptyState
            chrome={emptyChrome}
            onAction={handleEmptyAction}
          />
        </View>
      )}
      <SmsCancelAllDialog
        visible={cancelAllVisible}
        pendingCount={pending}
        scopeLabel={scopeName}
        loading={cancelAllBusy}
        onCancel={closeCancelAllDialog}
        onConfirm={confirmCancelAll}
      />
      <SmsRescanChooserDialog
        visible={rescan.chooserVisible}
        lastSyncAt={rescan.lastSmsSyncAt}
        dateDisplayFormat={rescan.dateDisplayFormat}
        timeDisplayFormat={rescan.timeDisplayFormat}
        loading={rescan.syncing}
        activeKind={rescan.activeKind}
        onCancel={rescan.close}
        onSoft={rescan.runSoft}
        onHard={rescan.runHard}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  loadingShell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  listHeader: {
    paddingTop: space[8],
    paddingBottom: space[4],
  },
  /** Bleed list cancels Screen inset — restore 12px for header tip/banners. */
  listHeaderBleed: {
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[8],
    paddingBottom: space[4],
  },
  parseFilterSlot: {
    marginTop: space[6],
  },
  searchSlot: {
    marginTop: space[6],
    marginBottom: space[4],
  },
  transferTip: {
    ...smsHelperText.body,
    marginTop: space[6],
    textAlign: 'center',
  },
  listContent: {
    flexGrow: 1,
  },
  fallback: {
    flex: 1,
  },
});
