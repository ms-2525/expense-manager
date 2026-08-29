/**
 * Analysis scope chrome — period field (Home geometry) + search-style filter chips.
 *
 * Filters are compact pills (not 52px dropdowns):
 *   [All accounts] [All] [All categories] [4 periods]
 * Tap a chip → SelectField sheet (same picker as forms / search filters).
 * Cashback rates appends FilterChip Categories / Payees on this same row.
 */

import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState, type ReactNode } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  ANALYSIS_GRAINS,
  ANALYSIS_PERIOD_COUNT_MAX,
  ANALYSIS_PERIOD_COUNT_MIN,
  DEFAULT_ANALYSIS_PERIOD_COUNT,
  formatGrainLabel,
  formatPeriodCountLabel,
  isAnalysisFlow,
  type AnalysisFlow,
  type AnalysisGrain,
} from '@/domain/analysis';
import {
  assertCustomRange,
  isoToLocalDate,
  todayIsoLocal,
  type DateDisplayFormat,
} from '@/domain/dates';
import { AppPressable } from '@/ui/components/AppPressable';
import { Button } from '@/ui/components/Button';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { DateField } from '@/ui/components/DateField';
import { fieldStyles } from '@/ui/components/fieldStyles';
import { SelectField, type SelectOption } from '@/ui/components/SelectField';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  layout,
  moneyFlow,
  radii,
  space,
  textStyles,
} from '@/ui/theme/tokens';

import type { MatrixCategoryOption } from './useAnalysis';

/** Per-chip palette so filters are scannable at a glance. */
type ChipTone = {
  solid: string;
  soft: string;
  border: string;
};

const CHIP_TONES: Record<
  Exclude<ChipSheetKey, 'flow'>,
  ChipTone
> = {
  account: {
    solid: colors.primaryInk,
    soft: colors.primarySoft,
    border: colors.btnPrimaryBorder,
  },
  category: {
    solid: colors.accentPurple,
    soft: colors.accentPurpleSoft,
    border: colors.purpleA55,
  },
  periodCount: {
    solid: colors.accentOrange,
    soft: colors.accentOrangeSoft,
    border: colors.orangeA55,
  },
};

function flowChipTone(flow: AnalysisFlow): ChipTone {
  if (flow === 'all') {
    return {
      solid: colors.primaryInk,
      soft: colors.primarySoft,
      border: colors.btnPrimaryBorder,
    };
  }
  if (flow === 'income') {
    return {
      solid: moneyFlow.income.solid,
      soft: moneyFlow.income.soft,
      border: moneyFlow.income.border,
    };
  }
  if (flow === 'transfer') {
    return {
      solid: moneyFlow.transfer.solid,
      soft: moneyFlow.transfer.soft,
      border: moneyFlow.transfer.border,
    };
  }
  if (flow === 'investment') {
    return {
      solid: colors.accentOrange,
      soft: colors.accentOrangeSoft,
      border: colors.orangeA45,
    };
  }
  return {
    solid: moneyFlow.expense.solid,
    soft: moneyFlow.expense.soft,
    border: moneyFlow.expense.border,
  };
}

function toneForChip(key: ChipSheetKey, flow: AnalysisFlow): ChipTone {
  if (key === 'flow') return flowChipTone(flow);
  return CHIP_TONES[key];
}

const GRAIN_HINTS: Record<AnalysisGrain, string> = {
  day: 'One calendar day per column',
  week: 'Monday–Sunday weeks',
  month: 'Calendar months',
  quarter: 'FY quarters',
  year: 'From your FY start month',
};

/**
 * Keep this list here (do not map a new import at module load).
 * Metro HMR leaves newly added named exports undefined and crashes the tab.
 * Order must match `ANALYSIS_FLOWS` in `domain/analysis/lines.ts`.
 */
const FLOW_OPTIONS: readonly { value: AnalysisFlow; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'expense', label: 'Expense' },
  { value: 'investment', label: 'Investment' },
  { value: 'income', label: 'Income' },
  { value: 'transfer', label: 'Transfer' },
];

function flowChipLabel(flow: AnalysisFlow): string {
  return FLOW_OPTIONS.find((o) => o.value === flow)?.label ?? 'Expense';
}

const PERIOD_COUNT_OPTIONS = Array.from(
  { length: ANALYSIS_PERIOD_COUNT_MAX - ANALYSIS_PERIOD_COUNT_MIN + 1 },
  (_, i) => {
    const n = ANALYSIS_PERIOD_COUNT_MIN + i;
    return { value: String(n), label: formatPeriodCountLabel(n) };
  },
);

type ChipSheetKey = 'account' | 'flow' | 'category' | 'periodCount';

const EMPTY_SHEET_IDS: Record<ChipSheetKey, number> = {
  account: 0,
  flow: 0,
  category: 0,
  periodCount: 0,
};

type AnalysisChromeProps = {
  grain: AnalysisGrain;
  /** When true, period is an inclusive custom date range (single column). */
  isCustomPeriod?: boolean;
  customStartIso?: string | null;
  customEndIso?: string | null;
  dateDisplayFormat: DateDisplayFormat;
  accountName: string;
  /** Includes “All accounts” plus accounts (optionally type-grouped). */
  accountOptions: SelectOption[];
  flow: AnalysisFlow;
  showFlow: boolean;
  /** Category chip — Categories matrix + cash-flow calendar only. */
  showCategory?: boolean;
  categoryOptions?: readonly MatrixCategoryOption[];
  categoryId?: string | null;
  onCategoryChange?: (categoryId: string | null) => void;
  /** Period-count chip — Categories matrix only (“4 periods”). Hidden in custom. */
  showPeriodCount?: boolean;
  /**
   * Shared grain + ‹ › period bar. False on cash-flow calendar (month nav
   * below is the period control). Default true.
   */
  showPeriodField?: boolean;
  periodCount?: number;
  onPeriodCountChange?: (n: number) => void;
  /** Newest period label (e.g. "Aug 26") — centre of the period field. */
  newestPeriodLabel: string;
  /** Full window range for a11y / reset hint when stepped away from now. */
  windowRangeLabel: string;
  periodOffset: number;
  canStepBack: boolean;
  canStepForward: boolean;
  onGrainChange: (g: AnalysisGrain) => void;
  onCustomRange: (startIso: string, endIso: string) => void;
  onAccountChange: (name: string) => void;
  onFlowChange: (f: AnalysisFlow) => void;
  /** +1 = further into the past; −1 = toward present. */
  onStepPeriod: (dir: 1 | -1) => void;
  onResetPeriod: () => void;
  /** When false, omit All accounts (card-statement doorway). Default true. */
  showAccount?: boolean;
  /**
   * Extra pills on the same horizontal chip row (cashback rates
   * Categories / Payees). Use FilterChip, not a nested FilterChipStrip.
   */
  afterChips?: ReactNode;
  /** Hide Transfer on the type sheet (Cashback report). */
  omitTransferFlow?: boolean;
};

type ScopeChip = {
  key: ChipSheetKey;
  label: string;
  emoji?: string | null;
  /** Non-default value — brighter chip (search “active filter” language). */
  active: boolean;
  accessibilityLabel: string;
};

export function AnalysisChrome({
  grain,
  isCustomPeriod = false,
  customStartIso = null,
  customEndIso = null,
  dateDisplayFormat,
  accountName,
  accountOptions,
  flow,
  showFlow,
  showCategory = false,
  categoryOptions = [],
  categoryId = null,
  onCategoryChange,
  showPeriodCount = false,
  showPeriodField = true,
  periodCount = DEFAULT_ANALYSIS_PERIOD_COUNT,
  onPeriodCountChange,
  newestPeriodLabel,
  windowRangeLabel,
  periodOffset,
  canStepBack,
  canStepForward,
  onGrainChange,
  onCustomRange,
  onAccountChange,
  onFlowChange,
  onStepPeriod,
  onResetPeriod,
  showAccount = true,
  afterChips,
  omitTransferFlow = false,
}: AnalysisChromeProps) {
  const [grainOpen, setGrainOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [draftStart, setDraftStart] = useState(todayIsoLocal());
  const [draftEnd, setDraftEnd] = useState(todayIsoLocal());
  const [customError, setCustomError] = useState<string | null>(null);
  const [sheetOpenId, setSheetOpenId] =
    useState<Record<ChipSheetKey, number>>(EMPTY_SHEET_IDS);

  const categorySelectOptions = useMemo(
    () =>
      categoryOptions.map((c) => ({
        value: c.id,
        label: c.icon ? `${c.icon}  ${c.name}` : c.name,
      })),
    [categoryOptions],
  );

  const selectedCategory = useMemo(() => {
    if (categoryId == null) return null;
    return categoryOptions.find((c) => c.id === categoryId) ?? null;
  }, [categoryId, categoryOptions]);

  const grainLabel = isCustomPeriod ? 'Custom' : formatGrainLabel(grain);
  const periodFieldLabel = newestPeriodLabel.trim() || grainLabel;
  const periodCountLabel = formatPeriodCountLabel(periodCount);
  /** Multi-column count only applies to grain mode. */
  const periodCountChipVisible = showPeriodCount && !isCustomPeriod;

  const periodA11y = isCustomPeriod
    ? `Period: custom range ${periodFieldLabel}. ${windowRangeLabel}. Change period`
    : periodOffset === 0
      ? `Period: ${periodFieldLabel}, ${grainLabel}. ${windowRangeLabel}. Change grain`
      : `Period: ${periodFieldLabel}, ${grainLabel}. ${windowRangeLabel}. Tap centre to jump to current, or change grain`;

  const chips = useMemo((): ScopeChip[] => {
    const list: ScopeChip[] = [];
    if (showAccount) {
      list.push({
        key: 'account',
        label: accountName,
        active: accountName !== 'All accounts',
        accessibilityLabel: `Account: ${accountName}. Tap to change`,
      });
    }
    if (showFlow) {
      const flowShown =
        omitTransferFlow && flow === 'transfer' ? 'all' : flow;
      list.push({
        key: 'flow',
        label: flowChipLabel(flowShown),
        active: flowShown !== 'all',
        accessibilityLabel: `Type: ${flowChipLabel(flowShown)}. Tap to change`,
      });
    }
    if (showCategory) {
      list.push({
        key: 'category',
        label: selectedCategory?.name ?? 'All categories',
        emoji: selectedCategory?.icon ?? null,
        active: selectedCategory != null,
        accessibilityLabel: selectedCategory
          ? `Category: ${selectedCategory.name}. Tap to change`
          : 'All categories. Tap to filter by category',
      });
    }
    if (periodCountChipVisible) {
      list.push({
        key: 'periodCount',
        label: periodCountLabel,
        active: periodCount !== DEFAULT_ANALYSIS_PERIOD_COUNT,
        accessibilityLabel: `Show ${periodCountLabel}. Tap to change how many columns`,
      });
    }
    return list;
  }, [
    showAccount,
    accountName,
    showFlow,
    flow,
    omitTransferFlow,
    showCategory,
    selectedCategory,
    periodCountChipVisible,
    periodCount,
    periodCountLabel,
  ]);

  function openChipSheet(key: ChipSheetKey) {
    setSheetOpenId((prev) => ({ ...prev, [key]: prev[key] + 1 }));
  }

  function openCustomEditor() {
    const today = todayIsoLocal();
    if (isCustomPeriod && customStartIso && customEndIso) {
      setDraftStart(customStartIso);
      setDraftEnd(customEndIso);
    } else {
      setDraftStart(today);
      setDraftEnd(today);
    }
    setCustomError(null);
    setCustomOpen(true);
  }

  function applyCustom() {
    try {
      const range = assertCustomRange(draftStart, draftEnd);
      onCustomRange(range.startIso, range.endIso);
      setCustomOpen(false);
      setCustomError(null);
    } catch (e) {
      setCustomError(
        e instanceof Error ? e.message : 'Invalid custom range.',
      );
    }
  }

  return (
    <>
      <View style={styles.wrap} collapsable={false}>
        {/* Period — same shell geometry as HomePeriodControl */}
        {showPeriodField ? (
        <View collapsable={false} style={styles.fieldShell}>
          {canStepBack ? (
            <AppPressable
              accessibilityRole="button"
              accessibilityLabel="Older periods"
              hitSlop={4}
              onPress={() => onStepPeriod(1)}
              style={styles.stepPress}
            >
              <Ionicons
                name="chevron-back"
                size={iconSize.header}
                color={colors.textPrimary}
              />
            </AppPressable>
          ) : (
            <View style={styles.stepPress} pointerEvents="none" />
          )}

          <View style={styles.modeSlot} collapsable={false}>
            <AppPressable
              accessibilityRole="button"
              accessibilityLabel={periodA11y}
              accessibilityState={{ expanded: grainOpen }}
              onPress={() => setGrainOpen(true)}
              onLongPress={periodOffset === 0 ? undefined : onResetPeriod}
              style={styles.modePress}
            >
              <Ionicons
                name="calendar-outline"
                size={iconSize.calendar}
                color={colors.primaryInk}
                style={styles.calendarIcon}
              />
              <Text
                style={styles.periodLabel}
                numberOfLines={1}
                ellipsizeMode="clip"
                adjustsFontSizeToFit
                minimumFontScale={0.88}
              >
                {periodFieldLabel}
              </Text>
              <Ionicons
                name="chevron-down"
                size={iconSize.chevron}
                color={colors.textMuted}
                style={styles.chevron}
              />
            </AppPressable>
          </View>

          {canStepForward ? (
            <AppPressable
              accessibilityRole="button"
              accessibilityLabel="Newer periods"
              hitSlop={4}
              onPress={() => onStepPeriod(-1)}
              style={styles.stepPress}
            >
              <Ionicons
                name="chevron-forward"
                size={iconSize.header}
                color={colors.textPrimary}
              />
            </AppPressable>
          ) : (
            <View style={styles.stepPress} pointerEvents="none" />
          )}
        </View>
        ) : null}

        {showPeriodField && periodOffset !== 0 ? (
          <AppPressable
            accessibilityRole="button"
            accessibilityLabel={`Jump to current period. Window: ${windowRangeLabel}`}
            onPress={onResetPeriod}
            style={styles.resetHint}
          >
            <Text style={styles.resetHintText} numberOfLines={1}>
              {windowRangeLabel} · tap for now
            </Text>
          </AppPressable>
        ) : null}

        {chips.length > 0 || afterChips ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={styles.chipScroll}
            contentContainerStyle={styles.chipRow}
          >
            {chips.map((chip) => {
              const tone = toneForChip(chip.key, flow);
              return (
                <AppPressable
                  key={chip.key}
                  accessibilityRole="button"
                  accessibilityLabel={chip.accessibilityLabel}
                  onPress={() => openChipSheet(chip.key)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: tone.soft,
                      borderColor: chip.active ? tone.solid : tone.border,
                    },
                    chip.active && styles.chipActive,
                  ]}
                >
                  {chip.emoji ? (
                    <Text style={styles.chipEmoji}>{chip.emoji}</Text>
                  ) : null}
                  <Text
                    style={[styles.chipLabel, { color: tone.solid }]}
                    numberOfLines={1}
                  >
                    {chip.label}
                  </Text>
                  <Ionicons
                    name="chevron-down"
                    size={12}
                    color={tone.solid}
                  />
                </AppPressable>
              );
            })}
            {afterChips}
          </ScrollView>
        ) : null}
      </View>

      {showAccount ? (
        <SelectField
          hideClosedField
          dense
          options={accountOptions}
          value={accountName}
          onChange={(v) => {
            if (v) onAccountChange(v);
          }}
          sheetTitle="Account"
          searchThreshold={8}
          openRequestId={sheetOpenId.account}
        />
      ) : null}
      {showFlow ? (
        <SelectField
          hideClosedField
          dense
          options={
            omitTransferFlow
              ? FLOW_OPTIONS.filter((o) => o.value !== 'transfer')
              : [...FLOW_OPTIONS]
          }
          value={omitTransferFlow && flow === 'transfer' ? 'all' : flow}
          onChange={(v) => {
            if (isAnalysisFlow(v)) onFlowChange(v);
          }}
          sheetTitle="Transaction type"
          searchThreshold={99}
          openRequestId={sheetOpenId.flow}
        />
      ) : null}
      {showCategory && onCategoryChange ? (
        <SelectField
          hideClosedField
          dense
          options={categorySelectOptions}
          value={categoryId}
          onChange={onCategoryChange}
          allowNone
          noneLabel="All categories"
          placeholder="All categories"
          sheetTitle="Category"
          searchThreshold={8}
          openRequestId={sheetOpenId.category}
        />
      ) : null}
      {periodCountChipVisible && onPeriodCountChange ? (
        <SelectField
          hideClosedField
          dense
          options={PERIOD_COUNT_OPTIONS}
          value={String(periodCount)}
          onChange={(v) => {
            if (v == null) return;
            const n = Number(v);
            if (Number.isFinite(n)) onPeriodCountChange(n);
          }}
          sheetTitle="Periods to show"
          searchThreshold={99}
          openRequestId={sheetOpenId.periodCount}
        />
      ) : null}

      <CenteredOverlay
        visible={grainOpen}
        onDismiss={() => setGrainOpen(false)}
        motionVariant="sheet"
        bodyStyle={selectSheetStyles.sheet}
      >
        <Text style={selectSheetStyles.sheetTitle}>Period</Text>
        <Text style={selectSheetStyles.sheetHint}>
          Choose a grain (day / week / month…) or a custom date range. Use ‹ ›
          to step grain windows through time.
        </Text>
        {ANALYSIS_GRAINS.map((g) => {
          const selected = !isCustomPeriod && grain === g;
          const label = formatGrainLabel(g);
          return (
            <AppPressable
              key={g}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`${label}. ${GRAIN_HINTS[g]}`}
              onPress={() => {
                onGrainChange(g);
                setGrainOpen(false);
              }}
              style={[
                selectSheetStyles.sheetRow,
                selected && selectSheetStyles.sheetRowSelected,
              ]}
            >
              <View style={styles.sheetRowBody}>
                <Text
                  style={[
                    selectSheetStyles.sheetRowLabel,
                    selected && selectSheetStyles.sheetRowLabelSelected,
                  ]}
                >
                  {label}
                </Text>
                <Text style={styles.sheetRowHint} numberOfLines={1}>
                  {GRAIN_HINTS[g]}
                </Text>
              </View>
              {selected ? (
                <Ionicons
                  name="checkmark"
                  size={iconSize.chevron}
                  color={colors.primaryInk}
                  style={selectSheetStyles.selectedCheck}
                />
              ) : (
                <View style={selectSheetStyles.selectedCheckSpacer} />
              )}
            </AppPressable>
          );
        })}
        <AppPressable
          accessibilityRole="button"
          accessibilityState={{ selected: isCustomPeriod }}
          accessibilityLabel="Custom. Pick start and end · max 360 days"
          onPress={() => {
            setGrainOpen(false);
            openCustomEditor();
          }}
          style={[
            selectSheetStyles.sheetRow,
            isCustomPeriod && selectSheetStyles.sheetRowSelected,
          ]}
        >
          <View style={styles.sheetRowBody}>
            <Text
              style={[
                selectSheetStyles.sheetRowLabel,
                isCustomPeriod && selectSheetStyles.sheetRowLabelSelected,
              ]}
            >
              Custom
            </Text>
            <Text style={styles.sheetRowHint} numberOfLines={1}>
              Pick start and end · max 360 days
            </Text>
          </View>
          {isCustomPeriod ? (
            <Ionicons
              name="checkmark"
              size={iconSize.chevron}
              color={colors.primaryInk}
              style={selectSheetStyles.selectedCheck}
            />
          ) : (
            <View style={selectSheetStyles.selectedCheckSpacer} />
          )}
        </AppPressable>
      </CenteredOverlay>

      <CenteredOverlay
        visible={customOpen}
        onDismiss={() => setCustomOpen(false)}
        motionVariant="sheet"
        bodyStyle={selectSheetStyles.sheet}
        footer={
          <View style={styles.customFooter}>
            <Button
              label="Cancel"
              variant="warning"
              onPress={() => setCustomOpen(false)}
              style={styles.customFooterBtn}
            />
            <Button
              label="Apply"
              variant="success"
              onPress={applyCustom}
              style={styles.customFooterBtn}
            />
          </View>
        }
      >
        <Text style={selectSheetStyles.sheetTitle}>Custom range</Text>
        <Text style={selectSheetStyles.sheetHint}>
          Inclusive dates · at most 360 days · one analysis period
        </Text>
        <DateField
          label="Start"
          valueIso={draftStart}
          dateDisplayFormat={dateDisplayFormat}
          maximumDate={isoToLocalDate(todayIsoLocal())}
          onChangeIso={setDraftStart}
        />
        <DateField
          label="End"
          valueIso={draftEnd}
          dateDisplayFormat={dateDisplayFormat}
          maximumDate={isoToLocalDate(todayIsoLocal())}
          onChangeIso={setDraftEnd}
        />
        {customError ? (
          <Text style={styles.customError}>{customError}</Text>
        ) : null}
      </CenteredOverlay>
    </>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    alignSelf: 'stretch',
    marginBottom: space[8],
    gap: space[6],
  },
  fieldShell: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    height: space[52],
    minHeight: space[52],
    maxHeight: space[52],
    borderRadius: radii.md,
    backgroundColor: colors.sheetScrim,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    overflow: 'hidden',
  },
  stepPress: {
    width: space[44],
    height: space[52],
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  modeSlot: {
    flex: 1,
    minWidth: 0,
    height: space[52],
  },
  modePress: {
    width: '100%',
    height: space[52],
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 0,
  },
  calendarIcon: {
    marginLeft: space[4],
    marginRight: space[6],
    flexShrink: 0,
  },
  periodLabel: {
    flex: 1,
    minWidth: 0,
    ...fieldStyles.valueText,
    includeFontPadding: false,
  },
  chevron: {
    marginLeft: space[2],
    marginRight: space[4],
    flexShrink: 0,
  },
  resetHint: {
    alignSelf: 'center',
    marginTop: -space[2],
    paddingVertical: space[2],
    paddingHorizontal: space[8],
  },
  resetHintText: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.primaryInk,
    textAlign: 'center',
  },
  chipScroll: {
    flexGrow: 0,
  },
  chipRow: {
    gap: space[8],
    alignItems: 'center',
    paddingVertical: space[2],
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    minHeight: 34,
    paddingVertical: space[6],
    paddingLeft: space[10],
    paddingRight: space[8],
    borderRadius: radii.pill,
    borderWidth: 1.5,
    maxWidth: 200,
  },
  /** Stronger border when filter is non-default. */
  chipActive: {
    borderWidth: 2,
  },
  chipEmoji: {
    fontSize: fontSize.sm,
    lineHeight: fontSize.sm + 4,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
  },
  chipLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    lineHeight: fontSize.sm + 4,
    flexShrink: 1,
    ...(Platform.OS === 'android'
      ? { includeFontPadding: false, textAlignVertical: 'center' as const }
      : null),
  },
  sheetRowBody: {
    flex: 1,
    minWidth: 0,
    gap: space[2],
  },
  sheetRowHint: {
    ...textStyles.subtext,
  },
  customError: {
    marginTop: space[8],
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
  },
  /** Same soft Cancel · Apply row as Search filters — sticky via overlay footer. */
  customFooter: {
    flexDirection: 'row',
    gap: space[10],
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[12],
    paddingBottom: space[14],
  },
  customFooterBtn: {
    flex: 1,
  },
});
