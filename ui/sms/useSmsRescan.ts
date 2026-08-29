import { useCallback, useRef, useState } from 'react';
import { Keyboard } from 'react-native';

import {
  createExclusiveActionLock,
  runExclusiveAction,
} from '@/ui/components/exclusiveActionLock';
import { useSms } from '@/ui/sms/SmsProvider';
import type { SmsRescanKind } from '@/ui/sms/smsRescanCopy';

/**
 * Soft / Hard refresh — shared by Inbox + Helper.
 *
 * - **Helper:** openSoft / openHard → single-kind confirm (`kind`) → confirm().
 * - **Inbox:** openChooser → chooser dialog with Soft + Hard → runSoft / runHard.
 *
 * Soft → catch-up (dismissed stay hidden). Hard → full rescan (dismissed SMS shown again).
 * Already-added never return in either path.
 */
export function useSmsRescan() {
  const {
    refreshCatchUp,
    refreshFullRescan,
    syncing,
    permissionStatus,
    lastSmsSyncAt,
    dateDisplayFormat,
    timeDisplayFormat,
  } = useSms();

  /** Helper: Soft/Hard button → confirm dialog kind. */
  const [kind, setKind] = useState<SmsRescanKind | null>(null);
  /** Inbox: header ↻ → chooser with both actions. */
  const [chooserVisible, setChooserVisible] = useState(false);
  const [activeKind, setActiveKind] = useState<SmsRescanKind | null>(null);
  const actionLockRef = useRef(createExclusiveActionLock());

  const rescanDisabled = syncing || permissionStatus !== 'granted';

  const openSoft = useCallback(() => {
    if (rescanDisabled) return;
    Keyboard.dismiss();
    setKind('soft');
  }, [rescanDisabled]);

  const openHard = useCallback(() => {
    if (rescanDisabled) return;
    Keyboard.dismiss();
    setKind('hard');
  }, [rescanDisabled]);

  const openChooser = useCallback(() => {
    if (rescanDisabled) return;
    Keyboard.dismiss();
    setChooserVisible(true);
  }, [rescanDisabled]);

  const close = useCallback(() => {
    if (syncing) return;
    setKind(null);
    setChooserVisible(false);
    setActiveKind(null);
  }, [syncing]);

  const confirm = useCallback(async () => {
    await runExclusiveAction(actionLockRef.current, async () => {
      if (syncing || kind == null) return;
      try {
        setActiveKind(kind);
        if (kind === 'soft') {
          await refreshCatchUp();
        } else {
          await refreshFullRescan();
        }
        setKind(null);
        setActiveKind(null);
      } catch {
        setActiveKind(null);
        // SmsProvider records syncError; keep dialog open for retry or dismiss.
      }
    });
  }, [syncing, kind, refreshCatchUp, refreshFullRescan]);

  const runSoft = useCallback(async () => {
    await runExclusiveAction(actionLockRef.current, async () => {
      if (syncing) return;
      try {
        setActiveKind('soft');
        await refreshCatchUp();
        setChooserVisible(false);
        setActiveKind(null);
      } catch {
        setActiveKind(null);
      }
    });
  }, [syncing, refreshCatchUp]);

  const runHard = useCallback(async () => {
    await runExclusiveAction(actionLockRef.current, async () => {
      if (syncing) return;
      try {
        setActiveKind('hard');
        await refreshFullRescan();
        setChooserVisible(false);
        setActiveKind(null);
      } catch {
        setActiveKind(null);
      }
    });
  }, [syncing, refreshFullRescan]);

  return {
    kind,
    chooserVisible,
    activeKind,
    openSoft,
    openHard,
    openChooser,
    close,
    confirm,
    runSoft,
    runHard,
    syncing,
    rescanDisabled,
    lastSmsSyncAt,
    dateDisplayFormat,
    timeDisplayFormat,
  };
}
