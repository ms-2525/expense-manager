/**
 * Shared unsaved-changes leave guard for stack screens and modal editors.
 *
 * Ambiguous leave (back / backdrop / footer Cancel) → dialog when dirty.
 * Save / delete-success / confirmed Discard call `allowLeaveOnce` first.
 * Second back while dialog open → Keep editing.
 */

import { useNavigation } from 'expo-router';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
} from 'react';

import { decideAmbiguousLeave } from '@/ui/navigation/unsavedLeaveDecision';

export type UnsavedLeaveGuardApi = {
  allowLeaveOnce: () => void;
};

type PendingLeave =
  | { kind: 'action'; action: object }
  | { kind: 'callback'; leave: () => void };

export type UseUnsavedLeaveGuardOptions = {
  isDirty: boolean;
  enabled?: boolean;
  /**
   * Subscribe to React Navigation `beforeRemove` (stack screens).
   * Set false for modal-only usage.
   */
  interceptBeforeRemove?: boolean;
  /** Optional handle for parents (e.g. delete success → leave without dialog). */
  leaveGuardRef?: MutableRefObject<UnsavedLeaveGuardApi | null>;
};

export type UnsavedLeaveGuard = {
  dialogVisible: boolean;
  keepEditing: () => void;
  discardAndLeave: () => void;
  allowLeaveOnce: () => void;
  /**
   * Ambiguous dismiss (backdrop / Android back on modal).
   * Runs `leave` immediately if allowed; otherwise opens the dialog.
   */
  requestLeave: (leave: () => void) => void;
};

export function useUnsavedLeaveGuard({
  isDirty,
  enabled = true,
  interceptBeforeRemove = true,
  leaveGuardRef,
}: UseUnsavedLeaveGuardOptions): UnsavedLeaveGuard {
  const navigation = useNavigation();
  const allowOnceRef = useRef(false);
  const pendingRef = useRef<PendingLeave | null>(null);
  const [dialogVisible, setDialogVisible] = useState(false);

  const keepEditing = useCallback(() => {
    pendingRef.current = null;
    setDialogVisible(false);
  }, []);

  const allowLeaveOnce = useCallback(() => {
    allowOnceRef.current = true;
  }, []);

  useEffect(() => {
    if (!leaveGuardRef) return;
    leaveGuardRef.current = { allowLeaveOnce };
    return () => {
      leaveGuardRef.current = null;
    };
  }, [leaveGuardRef, allowLeaveOnce]);

  const discardAndLeave = useCallback(() => {
    const pending = pendingRef.current;
    pendingRef.current = null;
    setDialogVisible(false);
    allowOnceRef.current = true;
    if (!pending) return;
    if (pending.kind === 'action') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      navigation.dispatch(pending.action as any);
    } else {
      pending.leave();
    }
  }, [navigation]);

  const requestLeave = useCallback(
    (leave: () => void) => {
      const decision = decideAmbiguousLeave({
        enabled,
        isDirty,
        allowOnce: allowOnceRef.current,
        dialogVisible,
      });
      if (decision === 'allow') {
        allowOnceRef.current = false;
        leave();
        return;
      }
      if (decision === 'keep_editing') {
        keepEditing();
        return;
      }
      pendingRef.current = { kind: 'callback', leave };
      setDialogVisible(true);
    },
    [enabled, isDirty, dialogVisible, keepEditing],
  );

  useEffect(() => {
    if (!interceptBeforeRemove) return;

    const unsub = navigation.addListener('beforeRemove', (e) => {
      const decision = decideAmbiguousLeave({
        enabled,
        isDirty,
        allowOnce: allowOnceRef.current,
        dialogVisible,
      });
      if (decision === 'allow') {
        allowOnceRef.current = false;
        return;
      }
      e.preventDefault();
      if (decision === 'keep_editing') {
        keepEditing();
        return;
      }
      pendingRef.current = { kind: 'action', action: e.data.action };
      setDialogVisible(true);
    });

    return unsub;
  }, [
    navigation,
    enabled,
    isDirty,
    dialogVisible,
    keepEditing,
    interceptBeforeRemove,
  ]);

  return {
    dialogVisible,
    keepEditing,
    discardAndLeave,
    allowLeaveOnce,
    requestLeave,
  };
}
