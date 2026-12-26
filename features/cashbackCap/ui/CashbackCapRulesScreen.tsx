/**
 * Cashback cap rules — list + editor (doorway: Cashback rates header shield).
 */

import { useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useLayoutEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { DEFAULT_AMOUNT_DISPLAY_FORMAT } from '@/domain/money';
import {
  listCashbackRates,
  listCreditCardAccounts,
  getMasterScopeMap,
  getUserProfile,
  openAppDatabase,
  type Account,
  type CashbackRate,
} from '@/storage/local';
import type { MasterScope } from '@/domain/masters';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { AppPressable } from '@/ui/components/AppPressable';
import { EmptyState } from '@/ui/components/EmptyState';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { HeaderIconButton, stackHeaderActionsStyle } from '@/ui/components/AppHeader';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { Screen } from '@/ui/components/Screen';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import {
  layout,
  radii,
  space,
} from '@/ui/theme/tokens';

import type { CashbackCapRule } from '../domain';
import {
  CashbackCapRuleError,
  createCashbackCapRule,
  deleteCashbackCapRule,
  listCashbackCapRules,
  updateCashbackCapRule,
} from '../storage/store';
import {
  CashbackCapRuleEditorSheet,
  type CashbackCapRuleDraft,
} from './CashbackCapRuleEditorSheet';
import { CashbackCapRuleListRow } from './CashbackCapRuleListRow';

export function CashbackCapRulesScreen() {
  const navigation = useNavigation();
  const { userId } = useDataMode();
  const notice = useNoticeDialog();
  const [rows, setRows] = useState<CashbackCapRule[]>([]);
  const [cards, setCards] = useState<Account[]>([]);
  const [rates, setRates] = useState<CashbackRate[]>([]);
  const [cashbackRateScope, setCashbackRateScope] =
    useState<MasterScope>('global');
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading();
  const [error, setError] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<CashbackCapRule | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CashbackCapRule | null>(
    null,
  );
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [amountDisplayFormat, setAmountDisplayFormat] = useState(
    DEFAULT_AMOUNT_DISPLAY_FORMAT,
  );

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setError('Profile not ready. Restart the app and try again.');
      return;
    }
    beginSoftLoad('cashback-cap-rules');
    setError(null);
    try {
      const db = await openAppDatabase();
      const [rules, creditCards, cashbackRates, scopes, profile] =
        await Promise.all([
          listCashbackCapRules(db, userId),
          listCreditCardAccounts(db, userId),
          listCashbackRates(db, userId, { allAccounts: true }),
          getMasterScopeMap(db, userId),
          getUserProfile(db, userId),
        ]);
      setRows(rules);
      setCards(creditCards);
      setRates(cashbackRates);
      setCashbackRateScope(scopes.cashback_rate);
      setCurrencySymbol(profile?.currencySymbol ?? '₹');
      setAmountDisplayFormat(
        profile?.amountDisplayFormat ?? DEFAULT_AMOUNT_DISPLAY_FORMAT,
      );
      markSoftPainted('cashback-cap-rules');
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Could not load cashback cap rules.',
      );
    } finally {
      setLoading(false);
    }
  }, [userId, beginSoftLoad, markSoftPainted, setLoading]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={stackHeaderActionsStyle.row}>
          <HeaderIconButton
            icon="add-outline"
            accessibilityLabel="Add cap rule"
            onPress={() => {
              setEditing(null);
              setEditorOpen(true);
            }}
          />
        </View>
      ),
    });
  }, [navigation]);

  const paint = listRefreshPaint({
    loading,
    error,
    rowCount: rows.length,
  });

  const cardNameById = new Map(cards.map((c) => [c.id, c.name]));

  async function handleSave(draft: CashbackCapRuleDraft) {
    if (!userId) return;
    setSaving(true);
    try {
      const db = await openAppDatabase();
      if (editing) {
        await updateCashbackCapRule(db, userId, editing.id, draft);
      } else {
        await createCashbackCapRule(db, userId, draft);
      }
      setEditorOpen(false);
      setEditing(null);
      await load();
    } catch (e) {
      const message =
        e instanceof CashbackCapRuleError || e instanceof Error
          ? e.message
          : 'Could not save cap rule.';
      notice.showNotice('Could not save', message);
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!userId || !deleteTarget) return;
    setSaving(true);
    try {
      const db = await openAppDatabase();
      await deleteCashbackCapRule(db, userId, deleteTarget.id);
      setDeleteTarget(null);
      setEditorOpen(false);
      setEditing(null);
      await load();
    } catch (e) {
      notice.showNotice(
        'Could not delete',
        e instanceof Error ? e.message : 'Could not delete cap rule.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      {paint === 'loading' ? (
        <View style={styles.centered}>
          <LoadingSpinner />
        </View>
      ) : paint === 'error' ? (
        <View style={styles.centered}>
          <LoadErrorState
            title="Could not load cap rules"
            body={error ?? 'Could not load cap rules.'}
            onRetry={() => void load()}
          />
        </View>
      ) : paint === 'empty' ? (
        <EmptyState
          icon="shield-outline"
          title="No cap rules"
          body="Limit combined cashback for selected % on a credit card per period."
          actionLabel="Add cap rule"
          onAction={() => {
            setEditing(null);
            setEditorOpen(true);
          }}
        />
      ) : (
        <>
          {error ? (
            <LoadErrorState
              title="Could not load cap rules"
              body={error}
              onRetry={() => void load()}
            />
          ) : null}
          <ScrollView
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
          >
            {rows.map((row) => (
              <AppPressable
                key={row.id}
                onPress={() => {
                  setEditing(row);
                  setEditorOpen(true);
                }}
                accessibilityRole="button"
                accessibilityLabel="Edit cap rule"
              >
                <GradientSurface
                  variant="custom"
                  borderRadius={radii.md}
                  style={styles.card}
                >
                  <CashbackCapRuleListRow
                    rule={row}
                    cardName={cardNameById.get(row.accountId) ?? 'Card'}
                    currencySymbol={currencySymbol}
                    amountDisplayFormat={amountDisplayFormat}
                  />
                </GradientSurface>
              </AppPressable>
            ))}
          </ScrollView>
        </>
      )}

      <CashbackCapRuleEditorSheet
        visible={editorOpen}
        editing={editing}
        creditCards={cards}
        rates={rates}
        cashbackRateScope={cashbackRateScope}
        saving={saving}
        onDismiss={() => {
          if (saving) return;
          setEditorOpen(false);
          setEditing(null);
        }}
        onSave={handleSave}
        onDelete={
          editing
            ? () => {
                setDeleteTarget(editing);
              }
            : undefined
        }
      />

      <WarningDialog
        visible={deleteTarget != null}
        title="Delete this cap rule?"
        message="Cashback totals will use uncapped amounts for these % again."
        confirmLabel="Delete rule"
        cancelLabel="Keep rule"
        confirmDestructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
      {notice.noticeDialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    gap: space[10],
    paddingBottom: layout.screenBottomPadding,
  },
  card: {
    paddingVertical: space[10],
    paddingHorizontal: space[10],
  },
});
