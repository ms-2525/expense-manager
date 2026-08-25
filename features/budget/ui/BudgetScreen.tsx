import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppPressable } from '@/ui/components/AppPressable';

import { AppHeader, HeaderIconButton } from '@/ui/components/AppHeader';
import { EmptyState } from '@/ui/components/EmptyState';
import { FilterChipStrip } from '@/ui/components/FilterChipStrip';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { SheetEnterShell } from '@/ui/navigation/SheetEnterShell';
import { useEnterTransitionReady } from '@/ui/navigation/useEnterTransitionReady';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { colors, fonts, fontSize, iconSize, radii, space } from '@/ui/theme/tokens';

import { ZodError } from 'zod';

import {
  BudgetConstraintError,
  formatBudgetGrainLabel,
  type BudgetFlow,
  type BudgetProjection,
} from '../domain';
import type { BudgetWriteInput } from '../storage/store';
import { BudgetCard } from './BudgetCard';
import { BudgetEditor, type BudgetEditorTarget } from './BudgetEditor';
import { BudgetLinkedSheet } from './BudgetLinkedSheet';
import { budgetWriteNotice } from './budgetNotices';
import { useBudgetPage } from './useBudgetPage';

const FLOW_CHIPS = [
  { key: 'expense', label: 'Expense', tone: 'red' as const },
  { key: 'income', label: 'Income', tone: 'green' as const },
  { key: 'investment', label: 'Investment', tone: 'amber' as const },
];

export function BudgetScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const enterReady = useEnterTransitionReady();
  const page = useBudgetPage(userId, enterReady);
  const { showNotice, showError, noticeDialog } = useNoticeDialog();
  const [editor, setEditor] = useState<BudgetEditorTarget | null>(null);
  const [saving, setSaving] = useState(false);
  const [linkedCategoryId, setLinkedCategoryId] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      void page.reload();
    }, [page.reload]),
  );

  if (!enterReady) return <SheetEnterShell />;

  async function save(input: BudgetWriteInput) {
    const id = editor?.mode === 'edit' ? editor.row.id : null;
    setSaving(true);
    try {
      await page.saveRow(id, input);
      setEditor(null);
    } catch (e) {
      if (e instanceof ZodError) {
        showNotice('Check your details', e.issues[0]?.message ?? 'Please check the form.');
        return;
      }
      if (e instanceof BudgetConstraintError) {
        const name =
          page.categoryOptions.find((o) => o.value === input.categoryId)?.label ??
          'This category';
        const copy = budgetWriteNotice(
          e,
          name,
          page.currencySymbol,
          page.amountFormat,
        );
        showNotice(copy.title, copy.message);
      } else {
        showError('Could not save', e);
      }
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (editor?.mode !== 'edit') return;
    setSaving(true);
    try {
      await page.removeRow(editor.row.id);
      setEditor(null);
    } catch (e) {
      showError('Could not delete', e);
    } finally {
      setSaving(false);
    }
  }

  function openCard(card: BudgetProjection) {
    const row = page.rows.find((r) => r.id === card.id);
    if (!row) return;
    setEditor({ mode: 'edit', row, flow: page.flow });
    setLinkedCategoryId(null);
  }

  function openAddSub(card: BudgetProjection) {
    const row = page.rows.find((r) => r.id === card.id);
    if (!row) return;
    setEditor({ mode: 'create-sub', parent: row, flow: page.flow });
  }

  function parentCount(categoryId: string): number {
    return page.rows.filter(
      (r) => r.categoryId === categoryId && r.parentBudgetId == null,
    ).length;
  }

  function linkedRows(categoryId: string): BudgetProjection[] {
    const ids = new Set(
      page.rows
        .filter((r) => r.categoryId === categoryId && r.parentBudgetId == null)
        .map((r) => r.id),
    );
    const out: BudgetProjection[] = [];
    for (const section of page.sections) {
      for (const group of section.groups) {
        if (ids.has(group.parent.id)) out.push(group.parent);
      }
    }
    return out;
  }

  const editorParentId =
    editor?.mode === 'create-sub'
      ? editor.parent.id
      : editor?.mode === 'edit'
        ? editor.row.parentBudgetId ?? editor.row.id
        : null;
  const editorCategoryId =
    editor?.mode === 'create-sub'
      ? editor.parent.categoryId
      : editor?.mode === 'edit'
        ? editor.row.categoryId
        : null;
  const slicedSubIds = new Set(
    page.rows
      .filter((r) => r.parentBudgetId === editorParentId && r.subcategoryId)
      .map((r) => r.subcategoryId as string),
  );
  if (editor?.mode === 'edit' && editor.row.subcategoryId) {
    slicedSubIds.delete(editor.row.subcategoryId);
  }
  const subcategoryOptions = page.subcategories
    .filter(
      (sub) =>
        sub.categoryId === editorCategoryId && !slicedSubIds.has(sub.id),
    )
    .map((sub) => ({ value: sub.id, label: sub.name }));

  const hasCards = page.sections.some((s) => s.groups.length > 0);

  if (page.loading) {
    return (
      <Screen>
        <AppHeader
          title="Budget"
          onBack={() => router.back()}
          right={
            <HeaderIconButton
              icon="add-outline"
              accessibilityLabel="Add budget"
              onPress={() =>
                setEditor({ mode: 'create', flow: page.flow })
              }
            />
          }
        />
        <View style={styles.center}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (page.error && !hasCards) {
    return (
      <Screen>
        <AppHeader title="Budget" onBack={() => router.back()} />
        <LoadErrorState
          title="Could not load budgets"
          body={page.error}
          onRetry={() => void page.reload()}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <AppHeader
        title="Budget"
        onBack={() => router.back()}
        right={
          <HeaderIconButton
            icon="add-outline"
            accessibilityLabel="Add budget"
            onPress={() => setEditor({ mode: 'create', flow: page.flow })}
          />
        }
      />
      <FilterChipStrip
        chips={FLOW_CHIPS}
        selectedKey={page.flow}
        onSelect={(key) => page.setFlow(key as BudgetFlow)}
        style={styles.chips}
      />
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {!hasCards ? (
          <EmptyState
            icon="pie-chart-outline"
            title="No budgets yet"
            body="Set an amount for a category and see how the month fills."
            actionLabel="Add budget"
            onAction={() => setEditor({ mode: 'create', flow: page.flow })}
          />
        ) : (
          page.sections.map((section) => {
            const collapsed = page.collapsed.has(section.grain);
            const empty = section.groups.length === 0;
            return (
              <View key={section.grain} style={styles.section}>
                <View style={styles.sectionHead}>
                  <AppPressable
                    accessibilityRole="button"
                    accessibilityLabel={`${formatBudgetGrainLabel(section.grain)} section`}
                    onPress={() => page.toggleCollapsed(section.grain)}
                    style={styles.sectionTitleHit}
                  >
                    <Text style={styles.sectionTitle}>
                      {formatBudgetGrainLabel(section.grain)}
                    </Text>
                    <View style={styles.counts}>
                      <CountPill label="ok" value={section.ok} tone="ok" />
                      <CountPill
                        label="warning"
                        value={section.warning}
                        tone="warning"
                      />
                      <CountPill label="red" value={section.red} tone="red" />
                    </View>
                  </AppPressable>
                  <View style={styles.arrows}>
                    <AppPressable
                      accessibilityLabel="Previous"
                      onPress={() => page.stepGrain(section.grain, 1)}
                      style={styles.arrow}
                    >
                      <Ionicons
                        name="chevron-back"
                        size={iconSize.chevron}
                        color={colors.textPrimary}
                      />
                    </AppPressable>
                    <AppPressable
                      accessibilityLabel="Next"
                      onPress={() => page.stepGrain(section.grain, -1)}
                      style={styles.arrow}
                    >
                      <Ionicons
                        name="chevron-forward"
                        size={iconSize.chevron}
                        color={colors.textPrimary}
                      />
                    </AppPressable>
                  </View>
                </View>
                <Text style={styles.range}>
                  {section.label} · {section.range}
                </Text>
                {collapsed || empty
                  ? null
                  : section.groups.map((group) => (
                      <BudgetCard
                        key={group.parent.id}
                        group={group}
                        currencySymbol={page.currencySymbol}
                        amountFormat={page.amountFormat}
                        dateFormat={page.dateFormat}
                        onPressParent={openCard}
                        onPressChild={openCard}
                        onAddSub={openAddSub}
                        linkedCount={parentCount(group.parent.categoryId)}
                        onOpenLinked={(card) =>
                          setLinkedCategoryId(card.categoryId)
                        }
                      />
                    ))}
              </View>
            );
          })
        )}
      </ScrollView>
      <BudgetEditor
        key={
          editor == null
            ? 'closed'
            : editor.mode === 'edit'
              ? `edit-${editor.row.id}`
              : editor.mode === 'create-sub'
                ? `sub-${editor.parent.id}`
                : `create-${editor.flow}`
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
        onSave={(input) => void save(input)}
        onDelete={() => void remove()}
      />
      <BudgetLinkedSheet
        visible={linkedCategoryId != null}
        rows={linkedCategoryId ? linkedRows(linkedCategoryId) : []}
        currencySymbol={page.currencySymbol}
        amountFormat={page.amountFormat}
        dateFormat={page.dateFormat}
        onDismiss={() => setLinkedCategoryId(null)}
        onPressRow={openCard}
      />
      {noticeDialog}
    </Screen>
  );
}

function CountPill({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: 'ok' | 'warning' | 'red';
}) {
  const color =
    tone === 'ok'
      ? colors.primary
      : tone === 'warning'
        ? colors.btnWarningLabel
        : colors.moneyNegative;
  return (
    <View style={[styles.countPill, { borderColor: color }]}>
      <Text style={[styles.countNum, { color }]}>{value}</Text>
      <Text style={[styles.countLab, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  chips: { marginBottom: space[12] },
  scroll: { gap: space[16], paddingBottom: space[32] },
  section: { gap: space[8] },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
  },
  sectionTitleHit: { flex: 1, gap: space[6] },
  sectionTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.lg,
    color: colors.textPrimary,
  },
  counts: { flexDirection: 'row', gap: space[6] },
  countPill: {
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingHorizontal: space[6],
    paddingVertical: 2,
    minWidth: 36,
    alignItems: 'center',
  },
  countNum: { fontFamily: fonts.semibold, fontSize: fontSize.sm },
  countLab: { fontFamily: fonts.regular, fontSize: fontSize.xs },
  arrows: { flexDirection: 'row' },
  arrow: { padding: space[6] },
  range: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
});
