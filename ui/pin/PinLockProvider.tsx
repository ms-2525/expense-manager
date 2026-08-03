/**
 * App-wide PIN lock host (ticket 12A).
 * Locks on cold start and when returning from background after the grace window.
 *
 * Motion: global `screenFadeMotion` via useOverlayMount (same as full-screen tools).
 * Modal animationType="none"; portals to OverlayHost (Fabric-safe).
 */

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
import {
  AppState,
  Modal,
  StyleSheet,
  Text,
  View,
  type AppStateStatus,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { APP_PIN_LENGTH, shouldLockAfterBackground } from '@/domain/pin';
import {
  isAppPinEnabled,
  openAppDatabase,
  verifyAppPin,
  wipeAllLocalUserData,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { screenFadeMotion, useOverlayMount } from '@/ui/motion';
import { OverlayPortal } from '@/ui/overlay/OverlayHost';
import { PinKeypad } from '@/ui/pin/PinKeypad';
import { APP_NAME } from '@/ui/branding';
import { colors, fonts, fontSize, layout, space } from '@/ui/theme/tokens';


type PinLockContextValue = {
  pinEnabled: boolean;
  /** Re-read pin_hash from DB (after set / clear / wipe). */
  refreshPinStatus: () => Promise<void>;
  /** Mark session unlocked until grace expires after background (e.g. just set PIN). */
  markSessionUnlocked: () => void;
};

const PinLockContext = createContext<PinLockContextValue | null>(null);

export function usePinLock(): PinLockContextValue {
  const ctx = useContext(PinLockContext);
  if (!ctx) {
    throw new Error('usePinLock must be used within PinLockProvider');
  }
  return ctx;
}

/** Optional — Settings root can show Off/On without throwing outside provider. */
export function usePinLockOptional(): PinLockContextValue | null {
  return useContext(PinLockContext);
}

type ForgotStep = 'none' | 'urge' | 'final';

export function PinLockProvider({ children }: { children: ReactNode }) {
  const { userId, isLoading } = useDataMode();
  const insets = useSafeAreaInsets();
  const [pinEnabled, setPinEnabled] = useState(false);
  const [sessionUnlocked, setSessionUnlocked] = useState(false);
  const [ready, setReady] = useState(false);
  const [buffer, setBuffer] = useState('');
  const [hint, setHint] = useState<string | null>(null);
  const [hintTone, setHintTone] = useState<'muted' | 'danger'>('muted');
  const [forgotStep, setForgotStep] = useState<ForgotStep>('none');
  const [wiping, setWiping] = useState(false);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  /** Wall-clock ms when we left `active`; null after handled return or cold start. */
  const backgroundedAtMsRef = useRef<number | null>(null);
  const verifyingRef = useRef(false);

  const refreshPinStatus = useCallback(async () => {
    if (!userId) {
      setPinEnabled(false);
      setReady(true);
      return;
    }
    try {
      const db = await openAppDatabase();
      const enabled = await isAppPinEnabled(db, userId);
      setPinEnabled(enabled);
      if (!enabled) {
        setSessionUnlocked(true);
      }
    } catch {
      // Fail closed: if we cannot read, do not unlock a previously locked session.
    } finally {
      setReady(true);
    }
  }, [userId]);

  useEffect(() => {
    if (isLoading) return;
    void refreshPinStatus();
  }, [isLoading, refreshPinStatus]);

  // Cold start / user change: PIN on → start locked; PIN off → unlocked.
  useEffect(() => {
    if (!ready) return;
    setSessionUnlocked(!pinEnabled);
    setBuffer('');
    setHint(null);
  }, [ready, userId]); // eslint-disable-line react-hooks/exhaustive-deps -- only re-lock on identity/ready, not after unlock

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      const prev = appStateRef.current;
      appStateRef.current = next;

      if (
        prev === 'active' &&
        (next === 'background' || next === 'inactive')
      ) {
        // Stamp leave time only — do not lock yet (30s grace).
        if (backgroundedAtMsRef.current == null) {
          backgroundedAtMsRef.current = Date.now();
        }
        return;
      }

      if (
        next === 'active' &&
        (prev === 'background' || prev === 'inactive')
      ) {
        const backgroundedAtMs = backgroundedAtMsRef.current;
        backgroundedAtMsRef.current = null;
        if (
          shouldLockAfterBackground({
            pinEnabled,
            backgroundedAtMs,
            nowMs: Date.now(),
          })
        ) {
          setSessionUnlocked(false);
          setBuffer('');
          setHint(null);
        }
      }
    });
    return () => sub.remove();
  }, [pinEnabled]);

  const locked = ready && pinEnabled && !sessionUnlocked;

  const markSessionUnlocked = useCallback(() => {
    setSessionUnlocked(true);
    setBuffer('');
    setHint(null);
  }, []);

  const onDigit = useCallback(
    (digit: string) => {
      if (verifyingRef.current || wiping) return;
      setHint(null);
      setHintTone('muted');
      setBuffer((prev) => {
        if (prev.length >= APP_PIN_LENGTH) return prev;
        const next = prev + digit;
        if (next.length === APP_PIN_LENGTH) {
          verifyingRef.current = true;
          void (async () => {
            try {
              if (!userId) return;
              const db = await openAppDatabase();
              const ok = await verifyAppPin(db, userId, next);
              if (ok) {
                setSessionUnlocked(true);
                setBuffer('');
                setHint(null);
              } else {
                setHint('Wrong PIN');
                setHintTone('danger');
                setBuffer('');
              }
            } catch {
              setHint('Could not verify PIN');
              setHintTone('danger');
              setBuffer('');
            } finally {
              verifyingRef.current = false;
            }
          })();
        }
        return next;
      });
    },
    [userId, wiping],
  );

  const onDelete = useCallback(() => {
    if (verifyingRef.current) return;
    setHint(null);
    setBuffer((prev) => prev.slice(0, -1));
  }, []);

  const onClear = useCallback(() => {
    if (verifyingRef.current) return;
    setHint(null);
    setHintTone('muted');
    setBuffer('');
  }, []);

  const doWipe = useCallback(async () => {
    if (!userId || wiping) return;
    setWiping(true);
    try {
      const db = await openAppDatabase();
      await wipeAllLocalUserData(db, userId);
      setPinEnabled(false);
      setSessionUnlocked(true);
      setForgotStep('none');
      setBuffer('');
      setHint(null);
    } catch (e) {
      setHint(e instanceof Error ? e.message : 'Wipe failed');
      setHintTone('danger');
      setForgotStep('none');
    } finally {
      setWiping(false);
    }
  }, [userId, wiping]);

  const value = useMemo(
    () => ({
      pinEnabled,
      refreshPinStatus,
      markSessionUnlocked,
    }),
    [pinEnabled, refreshPinStatus, markSessionUnlocked],
  );

  const { mounted, showContent } = useOverlayMount(locked);
  const fadeMotion = screenFadeMotion();

  return (
    <PinLockContext.Provider value={value}>
      {children}
      {mounted ? (
        <OverlayPortal>
          <Modal
            visible
            transparent
            animationType="none"
            statusBarTranslucent
            presentationStyle="fullScreen"
            onRequestClose={() => {
              /* Block Android back while locked */
            }}
          >
            {showContent ? (
              <Animated.View
                collapsable={false}
                entering={fadeMotion.entering}
                exiting={fadeMotion.exiting}
                style={[
                  styles.lockRoot,
                  {
                    paddingTop: insets.top + space[12],
                    paddingBottom: insets.bottom + space[12],
                  },
                ]}
              >
                <Text style={styles.eyebrow}>{APP_NAME}</Text>
                <Text style={styles.title}>App PIN</Text>
                <View style={styles.lockBody}>
                  <PinKeypad
                    label="Enter PIN"
                    value={buffer}
                    hint={hint}
                    hintTone={hintTone}
                    showForgot
                    onDigit={onDigit}
                    onDelete={onDelete}
                    onClear={onClear}
                    onForgot={() => setForgotStep('urge')}
                  />
                </View>
              </Animated.View>
            ) : null}

            {/* Nested confirms portal via CenteredOverlay; keep mounted with shell. */}
            <WarningDialog
              visible={locked && forgotStep === 'urge'}
              tone="warning"
              title="Forgot PIN?"
              message="This will erase all data on this device (accounts, transactions, settings)."
              footnote="You will have to replace the last backup you have, if any. PIN will be turned off after wipe."
              cancelLabel="Cancel"
              confirmLabel="Continue"
              confirmDestructive
              onCancel={() => setForgotStep('none')}
              onConfirm={() => setForgotStep('final')}
            />
            <WarningDialog
              visible={locked && forgotStep === 'final'}
              tone="danger"
              title="Erase everything?"
              message="This cannot be undone. All local data will be wiped and App PIN will be turned off."
              footnote="There is no undo."
              cancelLabel="Go back"
              confirmLabel="Wipe all data"
              confirmDestructive
              loading={wiping}
              onCancel={() => setForgotStep('none')}
              onConfirm={() => void doWipe()}
            />
          </Modal>
        </OverlayPortal>
      ) : null}
    </PinLockContext.Provider>
  );
}

const styles = StyleSheet.create({
  lockRoot: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: layout.screenHorizontalPadding,
  },
  lockBody: {
    flex: 1,
  },
  eyebrow: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    letterSpacing: 0.4,
  },
  title: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    marginTop: space[2],
    marginBottom: space[8],
  },
});
