/**
 * Auto-open next incomplete field while adding a transaction (blank / SMS).
 * Keeps TransactionForm free of chain state machines.
 * SMS starts with date/time already confirmed (`initialGuidedPickFlags`).
 * Last auto-ask is remarks. The bump waits until the picker Modal has
 * released the window (`afterHostImeFocus`). Opening the keyboard is
 * `focusHostTextInput` on RemarksField — one focus() is dropped on Android
 * and then ignored. Cancel still stops the chain.
 */

import { useCallback, useEffect, useRef, useState } from 'react';

import { afterHostImeFocus, afterOverlayExit } from '@/ui/motion';
import {
  buildGuidedEntrySnapshot,
  initialGuidedPickFlags,
  nextGuidedEntryStep,
  type GuidedEntryFields,
  type GuidedEntryMode,
  type GuidedEntrySnapshot,
  type GuidedEntryStep,
} from '@/ui/components/transactionGuidedEntry';

export type UseGuidedTransactionEntryArgs = {
  mode: GuidedEntryMode | null | undefined;
  /** Latest form values (read from a ref so timers see fresh data). */
  getFields: () => GuidedEntryFields;
  categoryHasSubs: (categoryId: string | null) => boolean;
};

export type UseGuidedTransactionEntryResult = {
  typeOpenRequestId: number;
  accountOpenRequestId: number;
  transferToOpenRequestId: number;
  dateOpenRequestId: number;
  timeOpenRequestId: number;
  categoryOpenRequestId: number;
  subOpenRequestId: number;
  remarksFocusRequestId: number;
  calcOpen: boolean;
  setCalcOpen: (open: boolean) => void;
  /** Hero / manual: bump account sheet open. */
  requestAccountOpen: () => void;
  requestTransferToOpen: () => void;
  requestDateOpen: () => void;
  requestTimeOpen: () => void;
  /** Non-guided category→sub (and guided after category with children). */
  requestSubOpen: () => void;
  completeStep: (
    step: GuidedEntryStep,
    overrides?: Partial<GuidedEntrySnapshot>,
  ) => void;
  dismissStep: (step: GuidedEntryStep) => void;
  /**
   * After a category pick: if guided was waiting on category, either arm
   * subcategory or advance to remarks. Always returns whether caller should
   * open sub. Pass the picked category id so the next-step snapshot is not
   * stale (patch has not re-rendered yet).
   */
  afterCategoryPicked: (
    hasSubs: boolean,
    overrides?: Partial<GuidedEntrySnapshot>,
  ) => { openSubcategory: boolean };
  /** Call when subcategory sheet was opened after category (guided hand-off). */
  markAwaitingSubcategory: () => void;
};

export function useGuidedTransactionEntry({
  mode,
  getFields,
  categoryHasSubs,
}: UseGuidedTransactionEntryArgs): UseGuidedTransactionEntryResult {
  const [typeOpenRequestId, setTypeOpenRequestId] = useState(0);
  const [accountOpenRequestId, setAccountOpenRequestId] = useState(0);
  const [transferToOpenRequestId, setTransferToOpenRequestId] = useState(0);
  const [dateOpenRequestId, setDateOpenRequestId] = useState(0);
  const [timeOpenRequestId, setTimeOpenRequestId] = useState(0);
  const [categoryOpenRequestId, setCategoryOpenRequestId] = useState(0);
  const [subOpenRequestId, setSubOpenRequestId] = useState(0);
  const [remarksFocusRequestId, setRemarksFocusRequestId] = useState(0);
  const [calcOpen, setCalcOpen] = useState(false);

  const cancelOpenRef = useRef<(() => void) | null>(null);
  const startFlags = mode ? initialGuidedPickFlags(mode) : null;
  const guidedRef = useRef({
    active: Boolean(mode),
    typeConfirmed: startFlags ? !startFlags.typeNeedsPick : true,
    dateConfirmed: startFlags ? !startFlags.dateNeedsPick : false,
    timeConfirmed: startFlags ? !startFlags.timeNeedsPick : false,
    awaiting: null as GuidedEntryStep | null,
  });

  const getFieldsRef = useRef(getFields);
  getFieldsRef.current = getFields;
  const categoryHasSubsRef = useRef(categoryHasSubs);
  categoryHasSubsRef.current = categoryHasSubs;

  const stop = useCallback(() => {
    guidedRef.current.active = false;
    guidedRef.current.awaiting = null;
    cancelOpenRef.current?.();
    cancelOpenRef.current = null;
  }, []);

  useEffect(
    () => () => {
      cancelOpenRef.current?.();
      cancelOpenRef.current = null;
    },
    [],
  );

  const snapshot = useCallback(
    (overrides?: Partial<GuidedEntrySnapshot>): GuidedEntrySnapshot => {
      const fields = getFieldsRef.current();
      const categoryId = overrides?.categoryId ?? fields.categoryId;
      return buildGuidedEntrySnapshot(
        fields,
        !guidedRef.current.typeConfirmed,
        categoryHasSubsRef.current(categoryId),
        {
          dateNeedsPick: !guidedRef.current.dateConfirmed,
          timeNeedsPick: !guidedRef.current.timeConfirmed,
          ...overrides,
        },
      );
    },
    [],
  );

  const openStep = useCallback(
    (step: GuidedEntryStep) => {
      if (!guidedRef.current.active) return;
      if (step === 'done') {
        stop();
        return;
      }
      if (step === 'remarks') {
        setRemarksFocusRequestId((n) => n + 1);
        stop();
        return;
      }
      guidedRef.current.awaiting = step;
      switch (step) {
        case 'type':
          setTypeOpenRequestId((n) => n + 1);
          break;
        case 'account':
          setAccountOpenRequestId((n) => n + 1);
          break;
        case 'transferTo':
          setTransferToOpenRequestId((n) => n + 1);
          break;
        case 'amount':
          setCalcOpen(true);
          break;
        case 'date':
          setDateOpenRequestId((n) => n + 1);
          break;
        case 'time':
          setTimeOpenRequestId((n) => n + 1);
          break;
        case 'category':
          setCategoryOpenRequestId((n) => n + 1);
          break;
        case 'subcategory':
          setSubOpenRequestId((n) => n + 1);
          break;
        default:
          break;
      }
    },
    [stop],
  );

  const scheduleAdvance = useCallback(
    (overrides?: Partial<GuidedEntrySnapshot>) => {
      if (!guidedRef.current.active) return;
      cancelOpenRef.current?.();
      const next = nextGuidedEntryStep(snapshot(overrides));
      const wait =
        next === 'remarks' ? afterHostImeFocus : afterOverlayExit;
      cancelOpenRef.current = wait(() => {
        cancelOpenRef.current = null;
        if (!guidedRef.current.active) return;
        openStep(nextGuidedEntryStep(snapshot(overrides)));
      });
    },
    [openStep, snapshot],
  );

  const completeStep = useCallback(
    (step: GuidedEntryStep, overrides?: Partial<GuidedEntrySnapshot>) => {
      if (!guidedRef.current.active) return;
      if (guidedRef.current.awaiting !== step) return;
      if (step === 'type') {
        guidedRef.current.typeConfirmed = true;
      }
      if (step === 'date') {
        guidedRef.current.dateConfirmed = true;
      }
      if (step === 'time') {
        guidedRef.current.timeConfirmed = true;
      }
      const confirmedFlags =
        step === 'type'
          ? { typeNeedsPick: false }
          : step === 'date'
            ? { dateNeedsPick: false }
            : step === 'time'
              ? { timeNeedsPick: false }
              : {};
      scheduleAdvance({ ...confirmedFlags, ...overrides });
    },
    [scheduleAdvance],
  );

  const dismissStep = useCallback(
    (step: GuidedEntryStep) => {
      if (!guidedRef.current.active) return;
      if (guidedRef.current.awaiting !== step) return;
      stop();
    },
    [stop],
  );

  const afterCategoryPicked = useCallback(
    (
      hasSubs: boolean,
      overrides?: Partial<GuidedEntrySnapshot>,
    ): { openSubcategory: boolean } => {
      const waiting =
        guidedRef.current.active && guidedRef.current.awaiting === 'category';
      if (!hasSubs) {
        if (waiting) scheduleAdvance(overrides);
        return { openSubcategory: false };
      }
      return { openSubcategory: true };
    },
    [scheduleAdvance],
  );

  const markAwaitingSubcategory = useCallback(() => {
    if (!guidedRef.current.active) return;
    if (guidedRef.current.awaiting !== 'category') return;
    guidedRef.current.awaiting = 'subcategory';
  }, []);

  // Start chain once when form mounts in blank/sms mode.
  useEffect(() => {
    if (!mode) return;
    guidedRef.current.active = true;
    const flags = initialGuidedPickFlags(mode);
    guidedRef.current.typeConfirmed = !flags.typeNeedsPick;
    guidedRef.current.dateConfirmed = !flags.dateNeedsPick;
    guidedRef.current.timeConfirmed = !flags.timeNeedsPick;
    const first = nextGuidedEntryStep(snapshot());
    const wait = first === 'remarks' ? afterHostImeFocus : afterOverlayExit;
    const cancel = wait(() => {
      if (!guidedRef.current.active) return;
      openStep(nextGuidedEntryStep(snapshot()));
    });
    cancelOpenRef.current = cancel;
    return () => {
      cancel();
      if (cancelOpenRef.current === cancel) {
        cancelOpenRef.current = null;
      }
    };
    // Mount-time start only for the given mode.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- start chain once
  }, [mode]);

  return {
    typeOpenRequestId,
    accountOpenRequestId,
    transferToOpenRequestId,
    dateOpenRequestId,
    timeOpenRequestId,
    categoryOpenRequestId,
    subOpenRequestId,
    remarksFocusRequestId,
    calcOpen,
    setCalcOpen,
    requestAccountOpen: () => setAccountOpenRequestId((n) => n + 1),
    requestTransferToOpen: () => setTransferToOpenRequestId((n) => n + 1),
    requestDateOpen: () => setDateOpenRequestId((n) => n + 1),
    requestTimeOpen: () => setTimeOpenRequestId((n) => n + 1),
    requestSubOpen: () => setSubOpenRequestId((n) => n + 1),
    completeStep,
    dismissStep,
    afterCategoryPicked,
    markAwaitingSubcategory,
  };
}
