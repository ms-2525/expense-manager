import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { useRouter, type Href } from 'expo-router';

import {
  processLiveSms,
  runCatchUpSync,
  runFullRescan,
  loadSmsParseContext,
  type SmsParseContext,
} from '@/application/sms';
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
  findSmsCandidate,
  matchesAccountInboxScope,
  type SmsCandidate,
} from '@/domain/sms';
import {
  checkSmsReadPermission,
  isSmsFeatureAvailable,
  recheckSmsReadPermission,
  requestSmsReadPermission,
  startSmsJsLivenessHeartbeat,
  stopSmsJsLivenessHeartbeat,
  subscribeToIncomingSms,
  type CapturedSmsMessage,
} from '@/capture';
import { loadSmsTrayPayeeName } from '@/features/smsPayeeAliases/loadSmsTrayPayeeName';
import {
  getSmsInAppAskState,
  setSmsInAppAskState,
  type SmsInAppAskState,
} from '@/storage/sms/permissionAsk';
import { openAppDatabase, upsertSmsFingerprintCancelled } from '@/storage/local';
import { getSmsHelperSettings, getSmsSyncState } from '@/storage/local/smsHelper';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { showSmsCandidateNotification } from '@/ui/sms/notifications';
import { syncSmsLiveTrayGate } from '@/ui/sms/syncSmsLiveTrayGate';
import { navigateSmsInboxAdd } from '@/ui/sms/smsInboxAddNavigate';
import { useSmsNotificationTapOpen } from '@/ui/sms/useSmsNotificationTapOpen';
import { smsNotificationTapBodyFor } from '@/ui/sms/smsNotificationTap';
import {
  hideInboxCandidateForDismiss,
  removeInboxCandidateAsAdded,
  restoreInboxCandidateAfterDismissFail,
} from '@/ui/sms/inboxCandidateState';
import {
  formatSmsSyncError,
  logSmsSyncError,
} from '@/ui/sms/smsSyncError';

export type SmsPermissionStatus = 'unavailable' | 'unknown' | 'granted' | 'denied';

type SmsContextValue = {
  featureAvailable: boolean;
  permissionStatus: SmsPermissionStatus;
  permissionChecking: boolean;
  inAppAskState: SmsInAppAskState;
  showPermissionAsk: boolean;
  lastCapturedSms: CapturedSmsMessage | null;
  candidates: SmsCandidate[];
  syncing: boolean;
  /** True after first inbox rebuild (or we know we will not load). */
  inboxReady: boolean;
  syncError: string | null;
  lastSmsSyncAt: string | null;
  parsingEnabled: boolean;
  liveNotificationsEnabled: boolean;
  parseContext: SmsParseContext | null;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  dateDisplayFormat: DateDisplayFormat;
  timeDisplayFormat: TimeDisplayFormat;
  refreshPermission: () => Promise<void>;
  recheckPermission: () => Promise<void>;
  acceptInAppPermissionAsk: () => Promise<void>;
  declineInAppPermissionAsk: () => Promise<void>;
  prepareSmsEntry: () => void;
  dismissPermissionAsk: () => void;
  clearSyncError: () => void;
  refreshFeatureToggles: () => Promise<void>;
  refreshCatchUp: () => Promise<void>;
  refreshFullRescan: () => Promise<void>;
  cancelCandidate: (fingerprint: string) => Promise<void>;
  cancelScopedCandidates: (accountId?: string) => Promise<void>;
  /** Drop saved SMS from inbox list; DB already marked added by saveSmsTransaction. */
  markCandidateAdded: (fingerprint: string) => void;
  getCandidate: (fingerprint: string) => SmsCandidate | undefined;
  pendingCount: (accountId?: string) => number;
  navigateToAdd: (fingerprint: string, options?: { accountId?: string; transfer?: boolean }) => void;
};

const SmsContext = createContext<SmsContextValue | null>(null);

function filterCandidatesForScope(
  candidates: readonly SmsCandidate[],
  accountId: string | undefined,
  ctx: SmsParseContext | null,
): SmsCandidate[] {
  if (!accountId || !ctx) return [...candidates];
  const count = ctx.accountKeywordCounts[accountId] ?? 0;
  return candidates.filter((c) =>
    matchesAccountInboxScope(c.accountMatch, accountId, count),
  );
}

export function SmsProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { userId } = useDataMode();
  const featureAvailable = isSmsFeatureAvailable();
  const [permissionStatus, setPermissionStatus] =
    useState<SmsPermissionStatus>('unknown');
  const [permissionChecking, setPermissionChecking] = useState(false);
  /** null until AsyncStorage loads — avoids treating every cold start as "pending". */
  const [inAppAskState, setInAppAskState] = useState<SmsInAppAskState | null>(
    null,
  );
  const [showPermissionAsk, setShowPermissionAsk] = useState(false);
  const [lastCapturedSms, setLastCapturedSms] =
    useState<CapturedSmsMessage | null>(null);
  const [candidates, setCandidates] = useState<SmsCandidate[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [inboxReady, setInboxReady] = useState(!featureAvailable);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSmsSyncAt, setLastSmsSyncAt] = useState<string | null>(null);
  const [parsingEnabled, setParsingEnabled] = useState(false);
  const [liveNotificationsEnabled, setLiveNotificationsEnabled] = useState(false);
  const [parseContext, setParseContext] = useState<SmsParseContext | null>(null);
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [amountDisplayFormat, setAmountDisplayFormat] = useState(
    DEFAULT_AMOUNT_DISPLAY_FORMAT,
  );
  const [dateDisplayFormat, setDateDisplayFormat] = useState(
    DEFAULT_DATE_DISPLAY_FORMAT,
  );
  const [timeDisplayFormat, setTimeDisplayFormat] = useState(
    DEFAULT_TIME_DISPLAY_FORMAT,
  );
  const listenerRef = useRef<ReturnType<typeof subscribeToIncomingSms> | null>(
    null,
  );
  const refreshInFlight = useRef<Promise<void> | null>(null);
  const recheckInFlight = useRef(false);
  const syncInFlight = useRef(false);
  /** Keyword / foreground catch-up requested while syncInFlight — rerun once after current sync. */
  const pendingCatchUp = useRef(false);
  /** Stable live-handler deps — avoid re-subscribing the SMS listener on every context refresh. */
  const parseContextRef = useRef(parseContext);
  parseContextRef.current = parseContext;
  const candidatesRef = useRef(candidates);
  candidatesRef.current = candidates;
  const currencySymbolRef = useRef(currencySymbol);
  currencySymbolRef.current = currencySymbol;
  const amountDisplayFormatRef = useRef(amountDisplayFormat);
  amountDisplayFormatRef.current = amountDisplayFormat;
  const dateDisplayFormatRef = useRef(dateDisplayFormat);
  dateDisplayFormatRef.current = dateDisplayFormat;
  const timeDisplayFormatRef = useRef(timeDisplayFormat);
  timeDisplayFormatRef.current = timeDisplayFormat;
  /** In-flight live SMS bodies so concurrent duplicate broadcasts don't all notify. */
  const liveSmsInFlightRef = useRef(new Set<string>());

  const applyGranted = useCallback((granted: boolean) => {
    setPermissionStatus(granted ? 'granted' : 'denied');
  }, []);

  const refreshPermission = useCallback(async () => {
    if (!featureAvailable) {
      setPermissionStatus('unavailable');
      setInboxReady(true);
      return;
    }
    if (refreshInFlight.current) return refreshInFlight.current;
    refreshInFlight.current = (async () => {
      try {
        const granted = await checkSmsReadPermission();
        applyGranted(granted);
      } finally {
        refreshInFlight.current = null;
      }
    })();
    return refreshInFlight.current;
  }, [applyGranted, featureAvailable]);

  const recheckPermission = useCallback(async () => {
    if (!featureAvailable || recheckInFlight.current) return;
    recheckInFlight.current = true;
    setPermissionChecking(true);
    try {
      const granted = await recheckSmsReadPermission();
      applyGranted(granted);
    } finally {
      setPermissionChecking(false);
      recheckInFlight.current = false;
    }
  }, [applyGranted, featureAvailable]);

  const loadProfileDisplayPrefs = useCallback(async () => {
    if (!userId) return;
    const profile = await getUserProfile(await openAppDatabase(), userId);
    if (!profile) return;
    if (profile.currencySymbol) {
      setCurrencySymbol(profile.currencySymbol);
    }
    setAmountDisplayFormat(profile.amountDisplayFormat);
    setDateDisplayFormat(profile.dateDisplayFormat);
    setTimeDisplayFormat(profile.timeDisplayFormat);
  }, [userId]);

  const clearSyncError = useCallback(() => {
    setSyncError(null);
  }, []);

  const loadSyncState = useCallback(async () => {
    if (!userId) return;
    const db = await openAppDatabase();
    const sync = await getSmsSyncState(db, userId);
    setLastSmsSyncAt(sync?.lastSmsSyncAt ?? null);
  }, [userId]);

  const refreshFeatureToggles = useCallback(async () => {
    if (!userId) return;
    const db = await openAppDatabase();
    const settings = await getSmsHelperSettings(db, userId);
    const parsing = settings?.parsingEnabled ?? false;
    const live = settings?.liveNotificationsEnabled ?? false;
    setParsingEnabled(parsing);
    setLiveNotificationsEnabled(live);
    await syncSmsLiveTrayGate(db, userId, {
      parsingEnabled: parsing,
      liveNotificationsEnabled: live,
      skip: settings?.skip,
      currency: settings?.currency,
      expense: settings?.expense,
      income: settings?.income,
    });
    if (!parsing) {
      setCandidates([]);
      setInboxReady(true);
    }
  }, [userId]);

  /** Foreground / permission — full 90d∩100 inbox rebuild (same scan as ↻ minus clearing cancelled). */
  const refreshCatchUp = useCallback(async () => {
    if (!userId || !featureAvailable || permissionStatus !== 'granted') return;
    const db = await openAppDatabase();
    const settings = await getSmsHelperSettings(db, userId);
    if (!settings?.parsingEnabled) {
      setCandidates([]);
      setInboxReady(true);
      return;
    }
    if (syncInFlight.current) {
      pendingCatchUp.current = true;
      return;
    }
    syncInFlight.current = true;
    setSyncing(true);
    try {
      const db = await openAppDatabase();
      const [nextCandidates, ctx] = await Promise.all([
        runCatchUpSync(db, userId),
        loadSmsParseContext(db, userId),
      ]);
      setCandidates(nextCandidates);
      setParseContext(ctx);
      setSyncError(null);
      await loadSyncState();
      setInboxReady(true);
    } catch (error) {
      logSmsSyncError('catch-up', error);
      setSyncError(formatSmsSyncError(error));
    } finally {
      setSyncing(false);
      syncInFlight.current = false;
      if (pendingCatchUp.current) {
        pendingCatchUp.current = false;
        void refreshCatchUp();
      }
    }
  }, [userId, featureAvailable, permissionStatus, loadSyncState]);

  const refreshFullRescan = useCallback(async () => {
    if (!userId || !featureAvailable || permissionStatus !== 'granted') return;
    const db = await openAppDatabase();
    const settings = await getSmsHelperSettings(db, userId);
    if (!settings?.parsingEnabled) {
      setCandidates([]);
      setInboxReady(true);
      return;
    }
    if (syncInFlight.current) return;
    syncInFlight.current = true;
    setSyncing(true);
    try {
      const db = await openAppDatabase();
      const [nextCandidates, ctx] = await Promise.all([
        runFullRescan(db, userId),
        loadSmsParseContext(db, userId),
      ]);
      setCandidates(nextCandidates);
      setParseContext(ctx);
      setSyncError(null);
      await loadSyncState();
      setInboxReady(true);
    } catch (error) {
      logSmsSyncError('full-rescan', error);
      setSyncError(formatSmsSyncError(error));
    } finally {
      setSyncing(false);
      syncInFlight.current = false;
      if (pendingCatchUp.current) {
        pendingCatchUp.current = false;
        void refreshCatchUp();
      }
    }
  }, [userId, featureAvailable, permissionStatus, loadSyncState, refreshCatchUp]);

  const handleLiveMessage = useCallback(
    async (message: CapturedSmsMessage) => {
      if (!userId) return;
      const liveKey = `${message.originatingAddress ?? ''}|${message.body.trim()}`;
      if (liveSmsInFlightRef.current.has(liveKey)) return;
      liveSmsInFlightRef.current.add(liveKey);
      setLastCapturedSms(message);
      try {
        const db = await openAppDatabase();
        const { candidate, shouldNotify } = await processLiveSms(
          db,
          userId,
          message,
        );
        await loadSyncState();
        if (!candidate) return;
        setCandidates((prev) => {
          const rest = prev.filter((c) => c.fingerprint !== candidate.fingerprint);
          return [candidate, ...rest];
        });
        const ctx =
          parseContextRef.current ?? (await loadSmsParseContext(db, userId));
        setParseContext(ctx);
        setSyncError(null);
        if (shouldNotify) {
          const ownerAccountId =
            candidate.accountMatch.kind === 'unique'
              ? (candidate.accountMatch.matchedAccountIds[0] ?? null)
              : null;
          const payeeName = await loadSmsTrayPayeeName(
            db,
            userId,
            candidate.body,
            ownerAccountId,
          );
          await showSmsCandidateNotification(
            candidate,
            ctx.accounts,
            currencySymbolRef.current,
            dateDisplayFormatRef.current,
            timeDisplayFormatRef.current,
            amountDisplayFormatRef.current,
            payeeName,
          );
        }
      } catch (error) {
        logSmsSyncError('live-sms', error);
        setSyncError(formatSmsSyncError(error));
      } finally {
        liveSmsInFlightRef.current.delete(liveKey);
      }
    },
    [userId, loadSyncState],
  );

  const cancelCandidate = useCallback(
    async (fingerprint: string) => {
      if (!userId) return;
      // Row already slides out via Reanimated before this runs — skip
      // LayoutAnimation (JS-thread layout thrash felt choppy on Android).
      const hidden = hideInboxCandidateForDismiss(
        candidatesRef.current,
        parseContextRef.current,
        fingerprint,
      );
      candidatesRef.current = hidden.candidates;
      parseContextRef.current = hidden.parseContext;
      setCandidates(hidden.candidates);
      setParseContext(hidden.parseContext);
      try {
        const db = await openAppDatabase();
        await upsertSmsFingerprintCancelled(db, userId, fingerprint);
      } catch (error) {
        logSmsSyncError('inbox-dismiss', error);
        if (hidden.restore) {
          const restored = restoreInboxCandidateAfterDismissFail(
            candidatesRef.current,
            parseContextRef.current,
            hidden.restore,
          );
          candidatesRef.current = restored.candidates;
          parseContextRef.current = restored.parseContext;
          setCandidates(restored.candidates);
          setParseContext(restored.parseContext);
        }
        setSyncError(formatSmsSyncError(error));
      }
    },
    [userId],
  );

  const markCandidateAdded = useCallback((fingerprint: string) => {
    setCandidates((prev) =>
      removeInboxCandidateAsAdded(prev, null, fingerprint).candidates,
    );
    setParseContext((prev) =>
      removeInboxCandidateAsAdded([], prev, fingerprint).parseContext,
    );
  }, []);

  const cancelScopedCandidates = useCallback(
    async (accountId?: string) => {
      if (!userId) return;
      const toCancel = filterCandidatesForScope(
        candidates,
        accountId,
        parseContext,
      );
      if (toCancel.length === 0) return;
      const db = await openAppDatabase();
      await Promise.all(
        toCancel.map((c) =>
          upsertSmsFingerprintCancelled(db, userId, c.fingerprint),
        ),
      );
      const fingerprints = new Set(toCancel.map((c) => c.fingerprint));
      setCandidates((prev) => prev.filter((c) => !fingerprints.has(c.fingerprint)));
      if (parseContext) {
        const fingerprintStates = { ...parseContext.fingerprintStates };
        for (const c of toCancel) {
          fingerprintStates[c.fingerprint] = 'cancelled';
        }
        setParseContext({ ...parseContext, fingerprintStates });
      }
    },
    [userId, candidates, parseContext],
  );

  const getCandidate = useCallback(
    (fingerprint: string) =>
      findSmsCandidate(candidates, fingerprint, {
        body: smsNotificationTapBodyFor(fingerprint),
      }),
    [candidates],
  );

  const isCandidateInInbox = useCallback(
    (fingerprint: string) => Boolean(getCandidate(fingerprint)),
    [getCandidate],
  );

  const pendingCount = useCallback(
    (accountId?: string) =>
      filterCandidatesForScope(candidates, accountId, parseContext).length,
    [candidates, parseContext],
  );

  const navigateToAdd = useCallback(
    (
      fingerprint: string,
      options?: { accountId?: string; transfer?: boolean },
    ) => {
      navigateSmsInboxAdd(fingerprint, options, (href) => {
        router.push(href as Href);
      });
    },
    [router],
  );

  useSmsNotificationTapOpen({
    userId,
    featureAvailable,
    inboxReady,
    inboxRefreshing: syncing,
    isCandidateInInbox,
    openAdd: navigateToAdd,
  });

  const loadAskState = useCallback(async () => {
    const state = await getSmsInAppAskState();
    setInAppAskState(state);
    // Storage already decided — never leave the in-app ask dialog stuck open.
    if (state !== 'pending') {
      setShowPermissionAsk(false);
    }
  }, []);

  useEffect(() => {
    void loadAskState();
    void refreshPermission();
    void loadProfileDisplayPrefs();
    void refreshFeatureToggles();
  }, [loadAskState, refreshPermission, loadProfileDisplayPrefs, refreshFeatureToggles]);

  useEffect(() => {
    const onChange = (next: AppStateStatus) => {
      if (next === 'active') {
        void refreshPermission();
        void refreshCatchUp();
      }
    };
    const sub = AppState.addEventListener('change', onChange);
    return () => sub.remove();
  }, [refreshPermission, refreshCatchUp]);

  useEffect(() => {
    if (!featureAvailable || permissionStatus !== 'granted' || !parsingEnabled) {
      listenerRef.current?.remove();
      listenerRef.current = null;
      void stopSmsJsLivenessHeartbeat();
      return;
    }

    listenerRef.current?.remove();
    listenerRef.current = subscribeToIncomingSms((message) => {
      void handleLiveMessage(message);
    });

    const syncJsLiveness = (state: AppStateStatus) => {
      if (state === 'active') {
        startSmsJsLivenessHeartbeat();
      } else {
        // Refresh the native gate (payees, date format) before the heartbeat
        // file goes stale, so the receiver posts the latest tray line.
        void refreshFeatureToggles().finally(() => {
          void stopSmsJsLivenessHeartbeat();
        });
      }
    };
    syncJsLiveness(AppState.currentState);
    const livenessSub = AppState.addEventListener('change', syncJsLiveness);

    return () => {
      livenessSub.remove();
      listenerRef.current?.remove();
      listenerRef.current = null;
      void stopSmsJsLivenessHeartbeat();
    };
  }, [
    featureAvailable,
    permissionStatus,
    parsingEnabled,
    handleLiveMessage,
    refreshFeatureToggles,
  ]);

  useEffect(() => {
    if (permissionStatus === 'granted' && parsingEnabled) {
      void refreshCatchUp();
    } else if (!parsingEnabled) {
      setCandidates([]);
    } else if (
      permissionStatus === 'denied' ||
      permissionStatus === 'unavailable'
    ) {
      setInboxReady(true);
    }
  }, [permissionStatus, parsingEnabled, refreshCatchUp]);

  const acceptInAppPermissionAsk = useCallback(async () => {
    setShowPermissionAsk(false);
    setInAppAskState('accepted');
    // Persist in the background — awaiting AsyncStorage before requestMultiple
    // delayed the Android SMS system dialog by hundreds of ms on some devices.
    void setSmsInAppAskState('accepted');
    await requestSmsReadPermission();
    await refreshPermission();
  }, [refreshPermission]);

  const declineInAppPermissionAsk = useCallback(async () => {
    setShowPermissionAsk(false);
    setInAppAskState('declined');
    void setSmsInAppAskState('declined');
    await refreshPermission();
  }, [refreshPermission]);

  const prepareSmsEntry = useCallback(() => {
    if (!featureAvailable) return;
    void loadSyncState();
    // Settings may have changed date/amount/time format since last mount.
    void loadProfileDisplayPrefs();
    // Always re-check OS permission — do not block on the in-app Yes/No ask.
    void refreshPermission();
    void refreshFeatureToggles();
    if (inAppAskState === 'pending') {
      setShowPermissionAsk(true);
    }
    // Refresh ledger duplicate keys so “Possible duplicate” reflects manual
    // adds/edits without requiring a full SMS soft refresh.
    if (userId && permissionStatus === 'granted' && parsingEnabled) {
      void (async () => {
        try {
          const db = await openAppDatabase();
          const ctx = await loadSmsParseContext(db, userId);
          setParseContext(ctx);
        } catch {
          // Non-fatal — next catch-up/rescan will reload context.
        }
      })();
    }
  }, [
    featureAvailable,
    inAppAskState,
    refreshPermission,
    loadSyncState,
    loadProfileDisplayPrefs,
    refreshFeatureToggles,
    userId,
    permissionStatus,
    parsingEnabled,
  ]);

  const dismissPermissionAsk = useCallback(() => {
    setShowPermissionAsk(false);
  }, []);

  const value = useMemo(
    (): SmsContextValue => ({
      featureAvailable,
      permissionStatus,
      permissionChecking,
      inAppAskState: inAppAskState ?? 'pending',
      showPermissionAsk,
      lastCapturedSms,
      candidates,
      syncing,
      inboxReady,
      syncError,
      lastSmsSyncAt,
      parsingEnabled,
      liveNotificationsEnabled,
      parseContext,
      currencySymbol,
      amountDisplayFormat,
      dateDisplayFormat,
      timeDisplayFormat,
      refreshPermission,
      recheckPermission,
      acceptInAppPermissionAsk,
      declineInAppPermissionAsk,
      prepareSmsEntry,
      dismissPermissionAsk,
      clearSyncError,
      refreshFeatureToggles,
      refreshCatchUp,
      refreshFullRescan,
      cancelCandidate,
      cancelScopedCandidates,
      markCandidateAdded,
      getCandidate,
      pendingCount,
      navigateToAdd,
    }),
    [
      featureAvailable,
      permissionStatus,
      permissionChecking,
      inAppAskState,
      showPermissionAsk,
      lastCapturedSms,
      candidates,
      syncing,
      inboxReady,
      syncError,
      lastSmsSyncAt,
      parsingEnabled,
      liveNotificationsEnabled,
      parseContext,
      currencySymbol,
      amountDisplayFormat,
      dateDisplayFormat,
      timeDisplayFormat,
      refreshPermission,
      recheckPermission,
      acceptInAppPermissionAsk,
      declineInAppPermissionAsk,
      prepareSmsEntry,
      dismissPermissionAsk,
      clearSyncError,
      refreshFeatureToggles,
      refreshCatchUp,
      refreshFullRescan,
      cancelCandidate,
      cancelScopedCandidates,
      markCandidateAdded,
      getCandidate,
      pendingCount,
      navigateToAdd,
    ],
  );

  return <SmsContext.Provider value={value}>{children}</SmsContext.Provider>;
}

export function useSms(): SmsContextValue {
  const ctx = useContext(SmsContext);
  if (!ctx) {
    throw new Error('useSms must be used within SmsProvider');
  }
  return ctx;
}

export function useSmsOptional(): SmsContextValue | null {
  return useContext(SmsContext);
}
