/**
 * Full-page Budget card transaction list (`/budget/transactions`).
 * Rebuilds the tapped card + subcategory slice from live page data.
 */

import { useFocusEffect, useNavigation, useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/ui/components/Button';
import { EmptyState } from '@/ui/components/EmptyState';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { LoadingCenter } from '@/ui/components/LoadingSpinner';
import { Screen } from '@/ui/components/Screen';
import { TransactionDrillPage } from '@/ui/analysis/TransactionDrillPage';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import { useDataMode } from '@/storage/mode/DataModeContext';

import { parseBudgetDrillParams } from './budgetDrillRoute';
import {
  budgetCardSheetSubtitle,
  budgetCardShowsEdit,
  findBudgetPaintCard,
} from './budgetCardLines';
import { BudgetEditor } from './BudgetEditor';
import {
  budgetEditTargetForCard,
  budgetEditorSubcategoryOptions,
} from './budgetEditorTargets';
import { useBudgetEditorActions } from './useBudgetEditorActions';
import { useBudgetPage } from './useBudgetPage';

type Props = {
  raw: Record<string, string | string[] | undefined>;
};

export function BudgetDrillTransactionsScreen({ raw }: Props) {
  const navigation = useNavigation();
  const router = useRouter();
  const { userId } = useDataMode();
  const parsed = useMemo(() => parseBudgetDrillParams(raw), [raw]);
  const page = useBudgetPage(userId, true, {
    flow: parsed?.flow,
    offsets: parsed?.offsets,
  });
  const { showNotice, showError, noticeDialog } = useNoticeDialog();
  const { editor, setEditor, saving, save, remove } = useBudgetEditorActions({
    page,
    showNotice,
    showError,
  });

  useFocusEffect(
    useCallback(() => {
      void page.reload();
    }, [page.reload]),
  );

  const card = parsed
    ? findBudgetPaintCard(page.sections, parsed.cardId)
    : null;
  const sawCardRef = useRef(false);

  // Deleting this budget from the Edit overlay leaves the page automatically.
  useEffect(() => {
    if (page.loading) return;
    if (card) {
      sawCardRef.current = true;
      return;
    }
    if (sawCardRef.current && !page.error) {
      sawCardRef.current = false;
      router.back();
    }
  }, [card, page.error, page.loading, router]);

  const title = useMemo(() => {
    if (!parsed) return 'Transactions';
    const sub = parsed.subcategoryId
      ? page.subcategories.find((s) => s.id === parsed.subcategoryId)
      : null;
    const name = sub?.name ?? card?.name ?? '';
    const icon =
      sub?.icon ??
      card?.icon ??
      page.categories.find((c) => c.id === card?.categoryId)?.icon ??
      null;
    const emoji = resolveMasterEmoji(icon);
    return emoji ? `${emoji} ${name}` : name || 'Transactions';
  }, [card, page.categories, page.subcategories, parsed]);

  useLayoutEffect(() => {
    navigation.setOptions({ title });
  }, [navigation, title]);

  const lines = useMemo(() => {
    if (!card) return [];
    const all = page.linesForCard(card);
    return parsed?.subcategoryId
      ? all.filter((line) => line.subcategoryId === parsed.subcategoryId)
      : all;
  }, [card, page, parsed?.subcategoryId]);

  const subtitle = useMemo(() => {
    if (!card) return '';
    return card.clipStartIso && card.clipEndIso
      ? budgetCardSheetSubtitle({
          flow: card.flow,
          grain: card.grain,
          startIso: card.clipStartIso,
          endIso: card.clipEndIso,
          dateFormat: page.dateFormat,
        })
      : 'Not active in this box';
  }, [card, page.dateFormat]);

  if (!parsed) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.center}>
          <EmptyState
            icon="receipt-outline"
            title="Transactions not found"
            body="Open the budget card again."
            actionLabel="Back"
            onAction={() => router.back()}
          />
        </View>
      </Screen>
    );
  }

  const paintState = listRefreshPaint({
    loading: page.loading,
    error: page.error,
    rowCount: page.rows.length,
  });

  if (paintState === 'loading') {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <LoadingCenter />
      </Screen>
    );
  }

  if (paintState === 'error') {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.center}>
          <LoadErrorState
            title="Could not load budget"
            body={page.error ?? 'Could not load budget.'}
            onRetry={() => void page.reload()}
          />
        </View>
      </Screen>
    );
  }

  if (!card) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.center}>
          <EmptyState
            icon="wallet-outline"
            title="Budget not found"
            body="This budget is no longer here."
            actionLabel="Back"
            onAction={() => router.back()}
          />
        </View>
      </Screen>
    );
  }

  const canEdit = budgetCardShowsEdit(card);
  const subcategoryOptions = budgetEditorSubcategoryOptions(page, editor);

  return (
    <View style={styles.root}>
      <TransactionDrillPage
        title={card.name}
        subtitle={subtitle}
        currencySymbol={page.currencySymbol}
        amountDisplayFormat={page.amountFormat}
        dateDisplayFormat={page.dateFormat}
        transactions={lines}
        groupByDay
        compactHeader
        error={page.error}
        onPressTransaction={(transactionId) =>
          router.push(`/transactions/${transactionId}` as Href)
        }
        footer={
          canEdit ? (
            <Button
              label="Edit budget"
              variant="primary"
              onPress={() => {
                const target = budgetEditTargetForCard(page, card);
                if (target) setEditor(target);
              }}
            />
          ) : undefined
        }
      />
      <BudgetEditor
        key={
          editor?.mode === 'edit' ? `edit-${editor.row.id}` : 'closed'
        }
        visible={editor != null}
        target={editor}
        categoryOptions={page.categoryOptions}
        subcategoryOptions={subcategoryOptions}
        fyStartMonth={page.fyStartMonth}
        amountFormat={page.amountFormat}
        dateFormat={page.dateFormat}
        currencySymbol={page.currencySymbol}
        saving={saving}
        onDismiss={() => setEditor(null)}
        onSave={save}
        onDelete={remove}
      />
      {noticeDialog}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
