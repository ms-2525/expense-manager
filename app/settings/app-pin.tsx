/**
 * Settings → App PIN (ticket 12A).
 * Turn on / change / turn off with 4-digit confirm flows.
 */

import { useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { APP_PIN_LENGTH } from '@/domain/pin';
import {
  clearAppPin,
  isAppPinEnabled,
  openAppDatabase,
  setAppPin,
  verifyAppPin,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Button } from '@/ui/components/Button';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { Screen } from '@/ui/components/Screen';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { usePinLock } from '@/ui/pin/PinLockProvider';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';
import { PinKeypad } from '@/ui/pin/PinKeypad';
import {
  colors,
  fonts,
  fontSize,
  space,
  textStyles,
} from '@/ui/theme/tokens';

type Mode =
  | 'home'
  | 'set1'
  | 'set2'
  | 'verifyChange'
  | 'change1'
  | 'change2'
  | 'verifyOff';

const LABELS: Record<Exclude<Mode, 'home'>, string> = {
  set1: 'Create PIN',
  set2: 'Confirm PIN',
  verifyChange: 'Current PIN',
  change1: 'New PIN',
  change2: 'Confirm new PIN',
  verifyOff: 'Enter PIN to turn off',
};

export default function AppPinSettingsScreen() {
  const navigation = useNavigation();
  const { userId } = useDataMode();
  const { refreshPinStatus, markSessionUnlocked } = usePinLock();
  const [enabled, setEnabled] = useState(false);
  const [statusKnown, setStatusKnown] = useState(false);
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading();
  const [mode, setMode] = useState<Mode>('home');
  const [buffer, setBuffer] = useState('');
  const [pending, setPending] = useState('');
  const [hint, setHint] = useState<string | null>(null);
  const [hintTone, setHintTone] = useState<'muted' | 'danger'>('muted');
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setLoadError('Profile not ready.');
      return;
    }
    beginSoftLoad('app-pin');
    try {
      const db = await openAppDatabase();
      setEnabled(await isAppPinEnabled(db, userId));
      setStatusKnown(true);
      markSoftPainted('app-pin');
      setLoadError(null);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Could not load PIN status.');
    } finally {
      setLoading(false);
    }
  }, [userId, beginSoftLoad, markSoftPainted, setLoading]);

  const returnHome = useCallback(() => {
    setMode('home');
    setBuffer('');
    setPending('');
    setHint(null);
    setHintTone('muted');
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
      return () => {
        setMode('home');
        setBuffer('');
        setPending('');
        setHint(null);
      };
    }, [load]),
  );

  /** Header / Android back during Change / Turn off / Create → App PIN home. */
  useEffect(() => {
    const unsub = navigation.addListener('beforeRemove', (e) => {
      if (mode === 'home') return;
      e.preventDefault();
      returnHome();
    });
    return unsub;
  }, [navigation, mode, returnHome]);

  function resetKeypad() {
    setBuffer('');
    setHint(null);
    setHintTone('muted');
  }

  function startMode(next: Mode) {
    setMode(next);
    setPending('');
    resetKeypad();
  }

  async function completeFourDigits(entered: string, current: Mode) {
    if (!userId || busy) return;
    setBusy(true);
    try {
      const db = await openAppDatabase();
      switch (current) {
        case 'set1':
          setPending(entered);
          setMode('set2');
          resetKeypad();
          break;
        case 'set2':
          if (entered !== pending) {
            setHint('PINs did not match. Try again.');
            setHintTone('danger');
            setMode('set1');
            setPending('');
            setBuffer('');
            break;
          }
          await setAppPin(db, userId, entered);
          setEnabled(true);
          await refreshPinStatus();
          markSessionUnlocked();
          setMode('home');
          resetKeypad();
          break;
        case 'verifyChange': {
          const ok = await verifyAppPin(db, userId, entered);
          if (!ok) {
            setHint('Wrong PIN');
            setHintTone('danger');
            setBuffer('');
            break;
          }
          setMode('change1');
          resetKeypad();
          break;
        }
        case 'change1':
          setPending(entered);
          setMode('change2');
          resetKeypad();
          break;
        case 'change2':
          if (entered !== pending) {
            setHint('PINs did not match. Try again.');
            setHintTone('danger');
            setMode('change1');
            setPending('');
            setBuffer('');
            break;
          }
          await setAppPin(db, userId, entered);
          await refreshPinStatus();
          markSessionUnlocked();
          setMode('home');
          resetKeypad();
          break;
        case 'verifyOff': {
          const ok = await verifyAppPin(db, userId, entered);
          if (!ok) {
            setHint('Wrong PIN');
            setHintTone('danger');
            setBuffer('');
            break;
          }
          await clearAppPin(db, userId);
          setEnabled(false);
          await refreshPinStatus();
          markSessionUnlocked();
          setMode('home');
          resetKeypad();
          break;
        }
        default:
          break;
      }
    } catch (e) {
      setHint(e instanceof Error ? e.message : 'Something went wrong.');
      setHintTone('danger');
      setBuffer('');
    } finally {
      setBusy(false);
    }
  }

  function onDigit(digit: string) {
    if (busy || mode === 'home') return;
    setHint(null);
    setHintTone('muted');
    setBuffer((prev) => {
      if (prev.length >= APP_PIN_LENGTH) return prev;
      const next = prev + digit;
      if (next.length === APP_PIN_LENGTH) {
        const current = mode;
        setTimeout(() => void completeFourDigits(next, current), 80);
      }
      return next;
    });
  }

  function onDelete() {
    if (busy) return;
    setHint(null);
    setBuffer((prev) => prev.slice(0, -1));
  }

  function onClear() {
    if (busy) return;
    setHint(null);
    setHintTone('muted');
    setBuffer('');
  }

  const paint = listRefreshPaint({
    loading,
    error: loadError,
    rowCount: statusKnown ? 1 : 0,
  });

  if (mode === 'home' && paint === 'loading') {
    return (
      <Screen edges={['bottom', 'left', 'right']}>
        <View style={styles.center}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (mode === 'home' && (paint === 'error' || !statusKnown)) {
    return (
      <Screen edges={['bottom', 'left', 'right']}>
        <View style={styles.center}>
          <LoadErrorState
            title="Could not load PIN status"
            body={loadError ?? 'Could not load PIN status.'}
            onRetry={() => void load()}
          />
        </View>
      </Screen>
    );
  }

  if (mode !== 'home') {
    return (
      <Screen edges={['bottom', 'left', 'right']}>
        <View style={styles.keypadScreen}>
          <PinKeypad
            label={LABELS[mode]}
            value={buffer}
            hint={hint}
            hintTone={hintTone}
            revealDigits={mode === 'set2' || mode === 'change2'}
            onDigit={onDigit}
            onDelete={onDelete}
            onClear={onClear}
          />
          <Button
            label="Cancel"
            variant="secondary"
            onPress={returnHome}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['bottom', 'left', 'right']}>
      <View style={styles.body}>
        <Text style={styles.intro}>
          {enabled
            ? 'The lock screen appears when you open the app, and when you return after 30 seconds or more in the background. Quick switches under 30 seconds stay unlocked.'
            : 'Turn on a 4-digit PIN. The app asks for it on open, and when you return after 30 seconds or more in the background. Quick switches under 30 seconds stay unlocked.'}
        </Text>

        <GradientSurface variant="surface" style={styles.statusCard}>
          <Text style={styles.statusTitle}>
            {enabled ? 'PIN is on' : 'PIN is off'}
          </Text>
          <Text style={styles.statusDetail}>
            {enabled
              ? 'Change your PIN or turn it off below. Forgot PIN on the lock screen wipes this device.'
              : 'Optional. You can turn it off later from this screen.'}
          </Text>
        </GradientSurface>

        {loadError ? <Text style={styles.error}>{loadError}</Text> : null}

        <View style={styles.actions}>
          {!enabled ? (
            <Button
              label="Turn on PIN"
              variant="primary"
              onPress={() => startMode('set1')}
            />
          ) : (
            <>
              <Button
                label="Change PIN"
                variant="secondary"
                onPress={() => startMode('verifyChange')}
              />
              <Button
                label="Turn off PIN"
                variant="danger"
                onPress={() => startMode('verifyOff')}
              />
            </>
          )}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  keypadScreen: {
    flex: 1,
    justifyContent: 'space-between',
    paddingBottom: space[16],
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  /** Screen already applies `layout.screenHorizontalPadding`. */
  body: {
    flex: 1,
    paddingTop: space[12],
  },
  intro: {
    ...textStyles.subtext,
    lineHeight: 20,
    marginBottom: space[16],
  },
  statusCard: {
    padding: space[14],
    marginBottom: space[20],
  },
  statusTitle: {
    ...textStyles.titleAboveSubtext,
  },
  statusDetail: {
    ...textStyles.subtext,
    marginTop: space[4],
    lineHeight: 18,
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.btnDangerLabel,
    marginBottom: space[12],
  },
  actions: {
    gap: space[12],
  },
});
