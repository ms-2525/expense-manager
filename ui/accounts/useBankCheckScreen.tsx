/**
 * Load and edit bank check days for one account.
 * Match, gap, and the amount draft come from domain/bankCheck.
 */

import { useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { View } from 'react-native';

import {
  bankCheckAmountDraft,
  bankCheckBalanceDate,
  bankCheckDateMark,
  bankCheckEditorDateSeed,
  bankCheckEditorModel,
  compareBankBalance,
  type BankCheckEditorModel,
} from '@/domain/bankCheck';
import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  todayIsoLocal,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  parseAmountToMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  deleteBankCheckDay,
  getAccountBalanceMinorOnDate,
  getAccountBalancesThroughDates,
  listBankCheckDays,
  openAppDatabase,
  saveBankCheckDay,
  userFacingErrorMessage,
  type Account,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import {
  HeaderIconButton,
  stackHeaderActionsStyle,
} from '@/ui/components/AppHeader';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';
import type { BankCheckListDay } from '@/ui/accounts/BankCheckList';

type Presentation = {
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
};

function defaultBankCheckDate(openingAsOfDate: string): string {
  const today = todayIsoLocal();
  return today < openingAsOfDate ? openingAsOfDate : today;
}

const DEFAULT_PRESENTATION: Presentation = {
  currencySymbol: '₹',
  dateDisplayFormat: DEFAULT_DATE_DISPLAY_FORMAT,
  amountDisplayFormat: DEFAULT_AMOUNT_DISPLAY_FORMAT,
};

export function useBankCheckScreen(accountId: string | undefined) {
  const navigation = useNavigation();
  const { userId, isLoading: modeLoading } = useDataMode();
  const {
    loading,
    setLoading,
    beginSoftLoad,
    markSoftPainted,
    clearSoftPainted,
  } = useSoftRefreshLoading();
  const [days, setDays] = useState<BankCheckListDay[]>([]);
  const [balancesByDate, setBalancesByDate] = useState<ReadonlyMap<string, number>>(
    () => new Map(),
  );
  const [account, setAccount] = useState<Account | null>(null);
  const [presentation, setPresentation] = useState(DEFAULT_PRESENTATION);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [dateIso, setDateIso] = useState(todayIsoLocal);
  const [amountText, setAmountText] = useState('');
  const [appBalanceMinor, setAppBalanceMinor] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = useCallback(async () => {
    if (modeLoading) return;
    if (!userId || !accountId) {
      setError(accountId ? 'Profile not ready.' : 'Account not found.');
      setLoading(false);
      return;
    }
    beginSoftLoad(accountId);
    try {
      const db = await openAppDatabase();
      const stored = await listBankCheckDays(db, userId, accountId);
      const today = todayIsoLocal();
      const [profile, snapshot] = await Promise.all([
        getUserProfile(db, userId),
        getAccountBalancesThroughDates(db, userId, accountId, [
          ...new Set([...stored.map((day) => day.checkDate), today]),
        ]),
      ]);
      if (!snapshot) {
        setNotFound(true);
        setAccount(null);
        setDays([]);
        setBalancesByDate(new Map());
        setError(null);
        clearSoftPainted();
        return;
      }
      const balanceByDate = new Map(snapshot.balanceByDate);
      const seedDate = defaultBankCheckDate(snapshot.account.openingAsOfDate);
      if (!balanceByDate.has(seedDate)) {
        const seedBalance = await getAccountBalanceMinorOnDate(
          db,
          userId,
          accountId,
          seedDate,
        );
        if (seedBalance != null) balanceByDate.set(seedDate, seedBalance);
      }
      const nextPresentation: Presentation = {
        currencySymbol: profile?.currencySymbol ?? DEFAULT_PRESENTATION.currencySymbol,
        dateDisplayFormat:
          profile?.dateDisplayFormat ?? DEFAULT_PRESENTATION.dateDisplayFormat,
        amountDisplayFormat:
          profile?.amountDisplayFormat ?? DEFAULT_PRESENTATION.amountDisplayFormat,
      };
      const views: BankCheckListDay[] = stored.map((day) => {
        const balance = balanceByDate.get(day.checkDate);
        if (balance == null) {
          throw new Error('Could not read the balance for that day.');
        }
        const verdict = compareBankBalance({
          appBalanceMinor: balance,
          bankAmountMinor: day.amountMinor,
          currencySymbol: nextPresentation.currencySymbol,
          amountDisplayFormat: nextPresentation.amountDisplayFormat,
        });
        const dateMark = bankCheckDateMark(
          bankCheckBalanceDate({
            checkDate: day.checkDate,
            transactionDates: snapshot.transactionDates,
            openingAsOfDate: snapshot.account.openingAsOfDate,
          }),
          nextPresentation.dateDisplayFormat,
        );
        return {
          id: day.id,
          checkDate: day.checkDate,
          amountMinor: day.amountMinor,
          appBalanceMinor: balance,
          kind: verdict.kind,
          statusLabel: verdict.label,
          dateMarkKind: dateMark.kind,
          dateMarkText: dateMark.text,
        };
      });
      setPresentation(nextPresentation);
      setAccount(snapshot.account);
      setDays(views);
      setBalancesByDate(balanceByDate);
      setNotFound(false);
      setError(null);
      markSoftPainted(accountId);
    } catch (caught) {
      setError(
        userFacingErrorMessage(caught, 'Could not load bank checks.'),
      );
    } finally {
      setLoading(false);
    }
  }, [
    accountId,
    beginSoftLoad,
    clearSoftPainted,
    markSoftPainted,
    modeLoading,
    setLoading,
    userId,
  ]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const savedOnDate =
    days.find((day) => day.checkDate === dateIso)?.amountMinor ?? null;

  const model: BankCheckEditorModel = bankCheckEditorModel({
    checkDate: dateIso,
    openingAsOfDate: account?.openingAsOfDate ?? dateIso,
    amountText,
    savedAmountMinor: savedOnDate,
    appBalanceMinor,
    currencySymbol: presentation.currencySymbol,
    dateDisplayFormat: presentation.dateDisplayFormat,
    amountDisplayFormat: presentation.amountDisplayFormat,
  });

  const openAdd = useCallback(() => {
    if (!account) return;
    const date = defaultBankCheckDate(account.openingAsOfDate);
    const seed = bankCheckEditorDateSeed({
      dateIso: date,
      days,
      balancesByDate,
      amountDisplayFormat: presentation.amountDisplayFormat,
    });
    setEditingId(null);
    setDateIso(date);
    setAmountText(seed.amountText);
    setAppBalanceMinor(seed.appBalanceMinor);
    setEditorError(null);
    setEditorOpen(true);
  }, [account, balancesByDate, days, presentation.amountDisplayFormat]);

  const openEdit = useCallback(
    (day: BankCheckListDay) => {
      setEditingId(day.id);
      setDateIso(day.checkDate);
      setAmountText(
        bankCheckAmountDraft({
          amountText: '',
          amountTouched: false,
          savedAmountMinor: day.amountMinor,
          amountDisplayFormat: presentation.amountDisplayFormat,
        }),
      );
      setAppBalanceMinor(day.appBalanceMinor);
      setEditorError(null);
      setEditorOpen(true);
    },
    [presentation.amountDisplayFormat],
  );

  const onChangeDate = useCallback(
    (iso: string) => {
      const seed = bankCheckEditorDateSeed({
        dateIso: iso,
        days,
        balancesByDate,
        amountDisplayFormat: presentation.amountDisplayFormat,
      });
      setDateIso(iso);
      setAmountText(seed.amountText);
      setAppBalanceMinor(seed.appBalanceMinor);
    },
    [balancesByDate, days, presentation.amountDisplayFormat],
  );

  const onChangeAmount = useCallback((value: string) => {
    setAmountText(value);
  }, []);

  useEffect(() => {
    if (!editorOpen || !userId || !accountId) return;
    let cancelled = false;
    const requested = dateIso;
    void (async () => {
      try {
        const db = await openAppDatabase();
        const minor = await getAccountBalanceMinorOnDate(
          db,
          userId,
          accountId,
          requested,
        );
        if (cancelled) return;
        setAppBalanceMinor(minor);
        if (minor == null) return;
        setBalancesByDate((current) => {
          const next = new Map(current);
          next.set(requested, minor);
          return next;
        });
      } catch {
        // Keep the figure already shown for this date.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [accountId, dateIso, editorOpen, userId]);

  const handleSave = useCallback(async () => {
    if (!userId || !account || model.saveDisabled) return;
    setSaving(true);
    setEditorError(null);
    try {
      const amountMinor = parseAmountToMinor(
        amountText,
        presentation.amountDisplayFormat,
      );
      const db = await openAppDatabase();
      await saveBankCheckDay(db, userId, {
        accountId: account.id,
        checkDate: dateIso,
        amountMinor,
        editingId,
      });
      setEditorOpen(false);
      await load();
    } catch (caught) {
      setEditorError(
        userFacingErrorMessage(caught, 'Could not save this bank check.'),
      );
    } finally {
      setSaving(false);
    }
  }, [
    account,
    amountText,
    dateIso,
    editingId,
    load,
    model.saveDisabled,
    presentation.amountDisplayFormat,
    userId,
  ]);

  const confirmDeleteDay = useCallback(async () => {
    if (!userId || !editingId) return;
    setSaving(true);
    setEditorError(null);
    try {
      const db = await openAppDatabase();
      await deleteBankCheckDay(db, userId, editingId);
      setConfirmDelete(false);
      setEditorOpen(false);
      await load();
    } catch (caught) {
      setConfirmDelete(false);
      setEditorError(
        userFacingErrorMessage(caught, 'Could not delete this bank check.'),
      );
    } finally {
      setSaving(false);
    }
  }, [editingId, load, userId]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () =>
        account ? (
          <View style={stackHeaderActionsStyle.row}>
            <HeaderIconButton
              icon="add-outline"
              accessibilityLabel="Add bank check"
              onPress={openAdd}
            />
          </View>
        ) : null,
    });
  }, [account, navigation, openAdd]);

  return {
    loading,
    error,
    notFound,
    days,
    account,
    presentation,
    editorOpen,
    editing: editingId != null,
    dateIso,
    amountText,
    appBalanceMinor,
    model,
    saving,
    editorError,
    confirmDelete,
    reload: load,
    openAdd,
    openEdit,
    onChangeDate,
    onChangeAmount,
    closeEditor: () => {
      if (!saving) setEditorOpen(false);
    },
    handleSave,
    askDelete: () => setConfirmDelete(true),
    cancelDelete: () => setConfirmDelete(false),
    confirmDeleteDay,
  };
}
