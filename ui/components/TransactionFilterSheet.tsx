/**
 * Transaction search filter bottom sheet (ticket 08a).
 * Draft edits until Apply; Cancel discards; Clear all + per-section ✕.
 */

import { Ionicons } from '@expo/vector-icons';
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import type { DateDisplayFormat } from '@/domain/dates';
import { filterMastersForScope, type MasterScope } from '@/domain/masters';
import { formatPercentLabel, parseAmountToMinor, type AmountDisplayFormat, minorToAmountInput } from '@/domain/money';
import {
  allTransactionSearchFields,
  emptyCashbackSearchFilter,
  emptyTransactionSearchFilters,
  hasCustomTransactionSearchFields,
  pickSearchAccountIds,
  toggleTransactionSearchField,
  pruneSubcategoryIdsForCategories,
  type AttachmentPresenceFilter,
  type CashbackSearchFilter,
  type LinkPresenceFilter,
  type ReconciledFilter,
  type TransactionSearchFilters,
  type TransactionSearchStatus,
  type TransactionSearchTypeFilter,
} from '@/domain/transactions';
import { ActionOptionSheet } from '@/ui/components/ActionOptionSheet';
import { AmountCalculator } from '@/ui/components/AmountCalculator';
import { AmountField } from '@/ui/components/AmountField';
import { Button } from '@/ui/components/Button';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { DateField } from '@/ui/components/DateField';
import { FilterChip } from '@/ui/components/FilterChipStrip';
import { HideArchivedAccountsToggle } from '@/ui/components/HideArchivedAccountsToggle';
import { SearchQueryField } from '@/ui/components/SearchQueryField';
import { groupCardBoxStyles } from '@/ui/components/groupCardBox';
import {
  OverlaySheetFooter,
  selectSheetStyles,
} from '@/ui/components/selectSheetStyles';
import {
  TRANSACTION_SOURCE_ICON_SIZE,
  transactionSourceIcon,
} from '@/ui/components/transactionSourceIcon';
import { useOverlayHandoff } from '@/ui/motion';
import {
  filterSheetJumpClearsSearch,
  filterSheetJumpSections,
  filterSheetSectionScrollY,
  hideFilterSheetSectionWhenSearching,
  visibleFilterSheetChips,
  type FilterSheetJumpSectionId,
} from '@/ui/presentation/filterSheetSearch';
import { ledgerPeriodFlowLabel } from '@/ui/presentation/ledgerPeriodFlowCells';
import {
  ATTACHMENT_FILTER_OPTIONS,
  LINK_FILTER_OPTIONS,
  RECONCILED_FILTER_OPTIONS,
  SEARCH_FIELD_OPTIONS,
  STATUS_FILTER_OPTIONS,
  TYPE_FILTER_OPTIONS,
  groupFilterChipsByFlow,
  type FilterChipOption,
} from '@/ui/presentation/transactionSearchLabels';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  radii,
  space,
} from '@/ui/theme/tokens';

/** Shared calculator target — same pattern as AccountForm opening/credit. */
type FilterAmountField = 'min' | 'max';

/** Same flash length as Settings → Subcategories / Budget Linked. */
const SECTION_HIGHLIGHT_MS = 2200;

export type TransactionFilterSheetProps = {
  visible: boolean;
  onDismiss: () => void;
  /** Currently applied filters (seed draft when opening). */
  applied: TransactionSearchFilters;
  onApply: (next: TransactionSearchFilters) => void;
  accounts: FilterChipOption[];
  categories: FilterChipOption[];
  /** All subcategories with parent categoryId. */
  subcategories: (FilterChipOption & { categoryId: string })[];
  payees: FilterChipOption[];
  paymentModes: FilterChipOption[];
  tags: FilterChipOption[];
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  currencySymbol: string;
  /**
   * Apply-cashback page: Cashback % chips (No / Has / this account’s rates).
   * Search browse omits the section.
   */
  showCashbackFilter?: boolean;
  /** All cashback master rows (any account). Sheet scopes them to the draft account. */
  cashbackRates?: readonly { percentBp: number; accountId: string | null }[];
  cashbackScope?: MasterScope;
  /** Account-wise cashback rates: one account at a time. */
  accountPickMode?: 'multi' | 'single';
  /** Card-statement doorway: account cannot be changed. */
  accountLocked?: boolean;
};

function toggleId(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

function toggleType(
  list: TransactionSearchTypeFilter[],
  id: TransactionSearchTypeFilter,
): TransactionSearchTypeFilter[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

function toggleStatus(
  list: TransactionSearchStatus[],
  id: TransactionSearchStatus,
): TransactionSearchStatus[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

function cashbackFiltersEqual(
  a: CashbackSearchFilter,
  b: CashbackSearchFilter,
): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'exact' && b.kind === 'exact') {
    return a.percentBp === b.percentBp;
  }
  return true;
}

function SectionTitle({
  title,
  onClear,
  hasValue,
}: {
  title: string;
  onClear: () => void;
  hasValue: boolean;
}) {
  return (
    <View style={styles.sectionTitleRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {hasValue ? (
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel={`Clear ${title}`}
          onPress={onClear}
          hitSlop={8}
          style={styles.sectionClear}
        >
          <Ionicons name="close-circle" size={iconSize.close} color={colors.textMuted} />
        </AppPressable>
      ) : null}
    </View>
  );
}

function ChipFlowSections({
  options,
  selectedIds,
  onToggle,
}: {
  options: FilterChipOption[];
  selectedIds: string[];
  onToggle: (id: string) => void;
}) {
  const sections = groupFilterChipsByFlow(options);
  return (
    <>
      {sections.map((section, index) => (
        <View
          key={section.id}
          style={index > 0 ? styles.chipFlowSection : undefined}
        >
          <Text style={styles.subSectionTitle}>{section.label}</Text>
          <View style={styles.chipRow}>
            {section.chips.map((opt) => (
              <Chip
                key={opt.id}
                label={opt.label}
                emoji={opt.emoji}
                selected={selectedIds.includes(opt.id)}
                onPress={() => onToggle(opt.id)}
              />
            ))}
          </View>
        </View>
      ))}
    </>
  );
}

function Chip({
  label,
  emoji,
  selected,
  onPress,
}: {
  label: string;
  emoji?: string | null;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      {emoji ? <Text style={styles.chipEmoji}>{emoji}</Text> : null}
      <Text
        style={[styles.chipLabel, selected && styles.chipLabelSelected]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </AppPressable>
  );
}

/** Icon-only (or M) source chip — matches ledger source markers. */
function SourceChip({
  status,
  label,
  selected,
  onPress,
}: {
  status: TransactionSearchStatus;
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const icon = transactionSourceIcon(status);
  const color = selected ? colors.primaryInk : colors.textSoft;
  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.sourceChip, selected && styles.chipSelected]}
    >
      {status === 'manual' ? (
        <Text style={[styles.sourceManual, { color }]}>M</Text>
      ) : icon ? (
        <Ionicons
          name={icon.name}
          size={TRANSACTION_SOURCE_ICON_SIZE}
          color={color}
        />
      ) : null}
    </AppPressable>
  );
}

function FilterSheetBlock({
  sectionId,
  title,
  hasValue,
  onClear,
  highlighted,
  showDivider,
  onMeasureY,
  children,
}: {
  sectionId: FilterSheetJumpSectionId;
  title: string;
  hasValue: boolean;
  onClear: () => void;
  highlighted: boolean;
  showDivider: boolean;
  onMeasureY: (id: FilterSheetJumpSectionId, y: number) => void;
  children: ReactNode;
}) {
  return (
    <View
      collapsable={false}
      onLayout={(e) => onMeasureY(sectionId, e.nativeEvent.layout.y)}
      style={[
        selectSheetStyles.sheetListBleed,
        highlighted ? groupCardBoxStyles.highlighted : undefined,
      ]}
    >
      <View style={selectSheetStyles.sheetListContent}>
        <SectionTitle title={title} hasValue={hasValue} onClear={onClear} />
        {children}
      </View>
      {showDivider ? <View style={styles.sectionDivider} /> : null}
    </View>
  );
}

export function TransactionFilterSheet({
  visible,
  onDismiss,
  applied,
  onApply,
  accounts,
  categories,
  subcategories,
  payees,
  paymentModes,
  tags,
  dateDisplayFormat,
  amountDisplayFormat,
  currencySymbol,
  showCashbackFilter = false,
  cashbackRates = [],
  cashbackScope = 'global',
  accountPickMode = 'multi',
  accountLocked = false,
}: TransactionFilterSheetProps) {
  const [draft, setDraft] = useState<TransactionSearchFilters>(applied);
  const [minText, setMinText] = useState('');
  const [maxText, setMaxText] = useState('');
  const [calcField, setCalcField] = useState<FilterAmountField | null>(null);
  const [optionQuery, setOptionQuery] = useState('');
  const [jumpOpen, setJumpOpen] = useState(false);
  const [highlightSectionId, setHighlightSectionId] =
    useState<FilterSheetJumpSectionId | null>(null);
  const [sessionOpen, setSessionOpen] = useState(visible);

  const scrollRef = useRef<ScrollView>(null);
  const sectionYRef = useRef<Partial<Record<FilterSheetJumpSectionId, number>>>(
    {},
  );
  const pendingScrollIdRef = useRef<FilterSheetJumpSectionId | null>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handoff = useOverlayHandoff();

  if (visible !== sessionOpen) {
    setSessionOpen(visible);
    if (visible) {
      setDraft(applied);
      setOptionQuery('');
      setMinText(
        applied.minAmountMinor != null
          ? minorToAmountInput(applied.minAmountMinor, amountDisplayFormat)
          : '',
      );
      setMaxText(
        applied.maxAmountMinor != null
          ? minorToAmountInput(applied.maxAmountMinor, amountDisplayFormat)
          : '',
      );
    }
  }

  const subcategoryParentById = useMemo(() => {
    const m = new Map<string, string>();
    for (const s of subcategories) m.set(s.id, s.categoryId);
    return m;
  }, [subcategories]);

  const draftCashbackRateOptions = useMemo(() => {
    const owner =
      cashbackScope === 'account_wise' ? (draft.accountIds[0] ?? null) : null;
    return filterMastersForScope(
      [...cashbackRates],
      cashbackScope,
      owner,
    ).map((r) => ({
      percentBp: r.percentBp,
      label: formatPercentLabel(r.percentBp),
    }));
  }, [cashbackRates, cashbackScope, draft.accountIds]);

  const visibleSubs = useMemo(() => {
    if (draft.categoryIds.length === 0) return [];
    const parents = new Set(draft.categoryIds);
    return subcategories.filter((s) => parents.has(s.categoryId));
  }, [draft.categoryIds, subcategories]);

  const visibleAccounts = useMemo(
    () => visibleFilterSheetChips(accounts, optionQuery, draft.accountIds),
    [accounts, optionQuery, draft.accountIds],
  );
  const visibleCategories = useMemo(
    () => visibleFilterSheetChips(categories, optionQuery, draft.categoryIds),
    [categories, optionQuery, draft.categoryIds],
  );
  const visibleSubChips = useMemo(
    () =>
      visibleFilterSheetChips(
        visibleSubs,
        optionQuery,
        draft.subcategoryIds,
      ),
    [visibleSubs, optionQuery, draft.subcategoryIds],
  );
  const visiblePayees = useMemo(
    () => visibleFilterSheetChips(payees, optionQuery, draft.payeeIds),
    [payees, optionQuery, draft.payeeIds],
  );
  const visibleModes = useMemo(
    () =>
      visibleFilterSheetChips(
        paymentModes,
        optionQuery,
        draft.paymentModeIds,
      ),
    [paymentModes, optionQuery, draft.paymentModeIds],
  );
  const visibleTags = useMemo(
    () => visibleFilterSheetChips(tags, optionQuery, draft.tagIds),
    [tags, optionQuery, draft.tagIds],
  );

  const isSearching = optionQuery.trim().length > 0;
  const hideAccounts = hideFilterSheetSectionWhenSearching(
    isSearching,
    visibleAccounts.length,
  );
  const hideCategories = hideFilterSheetSectionWhenSearching(
    isSearching,
    visibleCategories.length,
  );
  const hideSubcategories = hideFilterSheetSectionWhenSearching(
    isSearching,
    visibleSubChips.length,
  );
  const hidePayees = hideFilterSheetSectionWhenSearching(
    isSearching,
    visiblePayees.length,
  );
  const hideModes = hideFilterSheetSectionWhenSearching(
    isSearching,
    visibleModes.length,
  );
  const hideTags = hideFilterSheetSectionWhenSearching(
    isSearching,
    visibleTags.length,
  );

  /** Min/Max rows — one AmountField config, one shared AmountCalculator. */
  const amountRangeFields = useMemo(
    () =>
      [
        { key: 'min' as const, label: 'Min', value: minText },
        { key: 'max' as const, label: 'Max', value: maxText },
      ] as const,
    [minText, maxText],
  );

  useEffect(() => {
    if (visible) return;
    setCalcField(null);
    // Keep optionQuery through the exit fade; it clears on the next open.
    setJumpOpen(false);
    setHighlightSectionId(null);
    pendingScrollIdRef.current = null;
    if (highlightTimerRef.current) {
      clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = null;
    }
  }, [visible]);

  const tryScrollToSection = useCallback((id: FilterSheetJumpSectionId) => {
    if (pendingScrollIdRef.current !== id) return;
    const y = sectionYRef.current[id];
    if (y == null) return;
    pendingScrollIdRef.current = null;
    scrollRef.current?.scrollTo({
      y: filterSheetSectionScrollY(y),
      animated: true,
    });
  }, []);

  const onMeasureY = useCallback(
    (id: FilterSheetJumpSectionId, y: number) => {
      sectionYRef.current[id] = y;
      tryScrollToSection(id);
    },
    [tryScrollToSection],
  );

  function visibleCountForJump(id: FilterSheetJumpSectionId): number {
    switch (id) {
      case 'accounts':
        return visibleAccounts.length;
      case 'categories':
        return visibleCategories.length;
      case 'subcategories':
        return visibleSubChips.length;
      case 'payees':
        return visiblePayees.length;
      case 'paymentModes':
        return visibleModes.length;
      case 'tags':
        return visibleTags.length;
      default:
        return 1;
    }
  }

  function jumpToSection(id: FilterSheetJumpSectionId) {
    const query = optionQuery;
    const count = visibleCountForJump(id);
    handoff(true, () => {
      if (
        filterSheetJumpClearsSearch({
          query,
          sectionId: id,
          visibleChipCount: count,
        })
      ) {
        setOptionQuery('');
      }
      pendingScrollIdRef.current = id;
      setHighlightSectionId(id);
      tryScrollToSection(id);
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = setTimeout(() => {
        setHighlightSectionId((cur) => (cur === id ? null : cur));
        highlightTimerRef.current = null;
      }, SECTION_HIGHLIGHT_MS);
    });
  }

  function patch(partial: Partial<TransactionSearchFilters>) {
    setDraft((prev) => {
      const next = { ...prev, ...partial };
      if (partial.categoryIds) {
        next.subcategoryIds = pruneSubcategoryIdsForCategories(
          next.subcategoryIds,
          partial.categoryIds,
          subcategoryParentById,
        );
      }
      return next;
    });
  }

  /** Empty = any; calculator always commits a valid display amount. */
  function parseAmountField(text: string): number | null {
    const t = text.trim();
    if (!t) return null;
    try {
      return Math.abs(parseAmountToMinor(t, amountDisplayFormat));
    } catch {
      return null;
    }
  }

  function handleApply() {
    onApply({
      ...draft,
      minAmountMinor: parseAmountField(minText),
      maxAmountMinor: parseAmountField(maxText),
    });
    onDismiss();
  }

  function handleClearAll() {
    const cleared = emptyTransactionSearchFilters();
    setDraft(cleared);
    setMinText('');
    setMaxText('');
    setOptionQuery('');
    // Clear all commits immediately — no Apply step (section ✕ stays draft-only).
    onApply(cleared);
    onDismiss();
  }

  function setLinkPresence(id: Exclude<LinkPresenceFilter, 'any'>) {
    setDraft((prev) => ({
      ...prev,
      linkPresence: prev.linkPresence === id ? 'any' : id,
    }));
  }

  function setReconciled(id: Exclude<ReconciledFilter, 'any'>) {
    setDraft((prev) => ({
      ...prev,
      reconciled: prev.reconciled === id ? 'any' : id,
    }));
  }

  function setAttachmentPresence(id: Exclude<AttachmentPresenceFilter, 'any'>) {
    setDraft((prev) => ({
      ...prev,
      attachmentPresence: prev.attachmentPresence === id ? 'any' : id,
    }));
  }

  function openJump() {
    Keyboard.dismiss();
    setJumpOpen(true);
  }

  return (
    <>
    <CenteredOverlay
      visible={visible}
      onDismiss={onDismiss}
      motionVariant="sheet"
      cardStyle={styles.card}
      bodyStyle={selectSheetStyles.sheet}
      scrollRef={scrollRef}
      footer={
        <OverlaySheetFooter>
          <Button
            label="Cancel"
            variant="warning"
            onPress={onDismiss}
          />
          <Button
            label="Apply"
            variant="success"
            onPress={handleApply}
          />
        </OverlaySheetFooter>
      }
    >
      <View style={styles.header}>
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel="Jump to section"
          onPress={openJump}
          style={styles.titlePress}
        >
          <Text style={selectSheetStyles.sheetTitleText}>
            Filters
          </Text>
          <Ionicons
            name="chevron-down"
            size={iconSize.chevron}
            color={colors.textMuted}
          />
        </AppPressable>
        <View style={styles.searchRow}>
          <SearchQueryField
            value={optionQuery}
            onChangeText={setOptionQuery}
            autoFocus={false}
            accessibilityLabel="Search filter options"
            style={styles.searchField}
          />
          <View style={styles.clearAllChip}>
            <FilterChip
              chip={{ key: 'clear-all', label: 'Clear all' }}
              selected={false}
              onPress={handleClearAll}
            />
          </View>
        </View>
      </View>

      <FilterSheetBlock
        sectionId="searchFields"
        title="Search fields"
        hasValue={hasCustomTransactionSearchFields(draft.searchFields)}
        onClear={() => patch({ searchFields: allTransactionSearchFields() })}
        highlighted={highlightSectionId === 'searchFields'}
        showDivider
        onMeasureY={onMeasureY}
      >
        <View style={styles.chipRow}>
          {SEARCH_FIELD_OPTIONS.map((opt) => (
            <Chip
              key={opt.id}
              label={opt.label}
              selected={draft.searchFields.includes(opt.id)}
              onPress={() =>
                patch({
                  searchFields: toggleTransactionSearchField(
                    draft.searchFields,
                    opt.id,
                  ),
                })
              }
            />
          ))}
        </View>
      </FilterSheetBlock>

      <FilterSheetBlock
        sectionId="types"
        title="Transaction type"
        hasValue={draft.types.length > 0}
        onClear={() => patch({ types: [] })}
        highlighted={highlightSectionId === 'types'}
        showDivider
        onMeasureY={onMeasureY}
      >
        <View style={styles.chipRow}>
          {TYPE_FILTER_OPTIONS.map((opt) => (
            <Chip
              key={opt.id}
              label={`${opt.glyph} ${ledgerPeriodFlowLabel(opt.id)}`}
              selected={draft.types.includes(opt.id)}
              onPress={() =>
                patch({ types: toggleType(draft.types, opt.id) })
              }
            />
          ))}
        </View>
      </FilterSheetBlock>

      <FilterSheetBlock
        sectionId="dates"
        title="Time frame"
        hasValue={Boolean(draft.startDateIso || draft.endDateIso)}
        onClear={() => patch({ startDateIso: null, endDateIso: null })}
        highlighted={highlightSectionId === 'dates'}
        showDivider
        onMeasureY={onMeasureY}
      >
        <View style={styles.dateRow}>
          <View style={styles.dateHalf}>
            <DateField
              label="Start"
              valueIso={draft.startDateIso ?? ''}
              dateDisplayFormat={dateDisplayFormat}
              compact
              showIcon={false}
              valueFontSize={14}
              onChangeIso={(iso) => patch({ startDateIso: iso })}
            />
          </View>
          <View style={styles.dateHalf}>
            <DateField
              label="End"
              valueIso={draft.endDateIso ?? ''}
              dateDisplayFormat={dateDisplayFormat}
              compact
              showIcon={false}
              valueFontSize={14}
              onChangeIso={(iso) => patch({ endDateIso: iso })}
            />
          </View>
        </View>
      </FilterSheetBlock>

      {hideAccounts ? null : (
        <FilterSheetBlock
          sectionId="accounts"
          title={
            accountPickMode === 'single'
              ? 'Account · pick one'
              : 'Account'
          }
          hasValue={!accountLocked && draft.accountIds.length > 0}
          onClear={() => {
            if (accountLocked) return;
            patch({ accountIds: [] });
          }}
          highlighted={highlightSectionId === 'accounts'}
          showDivider
          onMeasureY={onMeasureY}
        >
          <View style={styles.chipRow}>
            {visibleAccounts.map((opt) => (
              <Chip
                key={opt.id}
                label={opt.label}
                emoji={opt.emoji}
                selected={draft.accountIds.includes(opt.id)}
                onPress={() => {
                  if (accountLocked) return;
                  patch({
                    accountIds: pickSearchAccountIds(
                      draft.accountIds,
                      opt.id,
                      accountPickMode,
                    ),
                  });
                }}
              />
            ))}
            {accounts.length === 0 ? (
              <Text style={styles.hint}>No accounts</Text>
            ) : null}
          </View>
          {accountPickMode === 'single' && !accountLocked ? (
            <Text style={styles.hint}>
              Each card has its own cashback % list.
            </Text>
          ) : null}
          <HideArchivedAccountsToggle
            value={draft.hideArchivedAccounts}
            onValueChange={(hideArchivedAccounts) =>
              patch({ hideArchivedAccounts })
            }
          />
        </FilterSheetBlock>
      )}

      {showCashbackFilter ? (
        <FilterSheetBlock
          sectionId="cashback"
          title="Cashback %"
          hasValue={draft.cashback.kind !== 'any'}
          onClear={() => patch({ cashback: emptyCashbackSearchFilter() })}
          highlighted={highlightSectionId === 'cashback'}
          showDivider
          onMeasureY={onMeasureY}
        >
          <View style={styles.chipRow}>
            <Chip
              label="No cashback %"
              selected={draft.cashback.kind === 'none'}
              onPress={() =>
                patch({
                  cashback: cashbackFiltersEqual(draft.cashback, {
                    kind: 'none',
                  })
                    ? emptyCashbackSearchFilter()
                    : { kind: 'none' },
                })
              }
            />
            <Chip
              label="Has a cashback %"
              selected={draft.cashback.kind === 'has'}
              onPress={() =>
                patch({
                  cashback: cashbackFiltersEqual(draft.cashback, {
                    kind: 'has',
                  })
                    ? emptyCashbackSearchFilter()
                    : { kind: 'has' },
                })
              }
            />
            {draftCashbackRateOptions.map((opt) => {
              const next: CashbackSearchFilter = {
                kind: 'exact',
                percentBp: opt.percentBp,
              };
              return (
                <Chip
                  key={opt.percentBp}
                  label={opt.label}
                  selected={cashbackFiltersEqual(draft.cashback, next)}
                  onPress={() =>
                    patch({
                      cashback: cashbackFiltersEqual(draft.cashback, next)
                        ? emptyCashbackSearchFilter()
                        : next,
                    })
                  }
                />
              );
            })}
          </View>
        </FilterSheetBlock>
      ) : null}

      {hideCategories ? null : (
        <FilterSheetBlock
          sectionId="categories"
          title="Category"
          hasValue={draft.categoryIds.length > 0}
          onClear={() => patch({ categoryIds: [], subcategoryIds: [] })}
          highlighted={highlightSectionId === 'categories'}
          showDivider
          onMeasureY={onMeasureY}
        >
          <ChipFlowSections
            options={visibleCategories}
            selectedIds={draft.categoryIds}
            onToggle={(id) =>
              patch({
                categoryIds: toggleId(draft.categoryIds, id),
              })
            }
          />
        </FilterSheetBlock>
      )}

      {hideSubcategories ? null : (
        <FilterSheetBlock
          sectionId="subcategories"
          title="Subcategory"
          hasValue={draft.subcategoryIds.length > 0}
          onClear={() => patch({ subcategoryIds: [] })}
          highlighted={highlightSectionId === 'subcategories'}
          showDivider
          onMeasureY={onMeasureY}
        >
          {draft.categoryIds.length === 0 ? (
            <Text style={styles.hint}>Pick a category first</Text>
          ) : visibleSubs.length === 0 ? (
            <Text style={styles.hint}>No subcategories for selection</Text>
          ) : (
            <ChipFlowSections
              options={visibleSubChips}
              selectedIds={draft.subcategoryIds}
              onToggle={(id) =>
                patch({
                  subcategoryIds: toggleId(draft.subcategoryIds, id),
                })
              }
            />
          )}
        </FilterSheetBlock>
      )}

      {hidePayees ? null : (
        <FilterSheetBlock
          sectionId="payees"
          title="Payee"
          hasValue={draft.payeeIds.length > 0}
          onClear={() => patch({ payeeIds: [] })}
          highlighted={highlightSectionId === 'payees'}
          showDivider
          onMeasureY={onMeasureY}
        >
          <View style={styles.chipRow}>
            {visiblePayees.map((opt) => (
              <Chip
                key={opt.id}
                label={opt.label}
                emoji={opt.emoji}
                selected={draft.payeeIds.includes(opt.id)}
                onPress={() =>
                  patch({ payeeIds: toggleId(draft.payeeIds, opt.id) })
                }
              />
            ))}
          </View>
        </FilterSheetBlock>
      )}

      {hideModes ? null : (
        <FilterSheetBlock
          sectionId="paymentModes"
          title="Payment mode"
          hasValue={draft.paymentModeIds.length > 0}
          onClear={() => patch({ paymentModeIds: [] })}
          highlighted={highlightSectionId === 'paymentModes'}
          showDivider
          onMeasureY={onMeasureY}
        >
          <View style={styles.chipRow}>
            {visibleModes.map((opt) => (
              <Chip
                key={opt.id}
                label={opt.label}
                emoji={opt.emoji}
                selected={draft.paymentModeIds.includes(opt.id)}
                onPress={() =>
                  patch({
                    paymentModeIds: toggleId(draft.paymentModeIds, opt.id),
                  })
                }
              />
            ))}
          </View>
        </FilterSheetBlock>
      )}

      {hideTags ? null : (
        <FilterSheetBlock
          sectionId="tags"
          title="Tags"
          hasValue={draft.tagIds.length > 0}
          onClear={() => patch({ tagIds: [] })}
          highlighted={highlightSectionId === 'tags'}
          showDivider
          onMeasureY={onMeasureY}
        >
          <View style={styles.chipRow}>
            {visibleTags.map((opt) => (
              <Chip
                key={opt.id}
                label={opt.label}
                selected={draft.tagIds.includes(opt.id)}
                onPress={() =>
                  patch({ tagIds: toggleId(draft.tagIds, opt.id) })
                }
              />
            ))}
            {tags.length === 0 ? (
              <Text style={styles.hint}>No tags</Text>
            ) : null}
          </View>
        </FilterSheetBlock>
      )}

      <FilterSheetBlock
        sectionId="amount"
        title="Amount"
        hasValue={Boolean(minText.trim() || maxText.trim())}
        onClear={() => {
          setMinText('');
          setMaxText('');
          patch({ minAmountMinor: null, maxAmountMinor: null });
        }}
        highlighted={highlightSectionId === 'amount'}
        showDivider
        onMeasureY={onMeasureY}
      >
        <View style={styles.amountRow}>
          {amountRangeFields.map((field) => (
            <View key={field.key} style={styles.amountField}>
              <AmountField
                label={field.label}
                compact
                emptyDisplay="Any"
                value={field.value}
                amountDisplayFormat={amountDisplayFormat}
                currencySymbol={currencySymbol}
                onChangeValue={
                  field.key === 'min' ? setMinText : setMaxText
                }
                onRequestCalculator={() => setCalcField(field.key)}
              />
            </View>
          ))}
        </View>
      </FilterSheetBlock>

      <FilterSheetBlock
        sectionId="link"
        title="Link"
        hasValue={draft.linkPresence !== 'any'}
        onClear={() => patch({ linkPresence: 'any' })}
        highlighted={highlightSectionId === 'link'}
        showDivider
        onMeasureY={onMeasureY}
      >
        <View style={styles.chipRow}>
          {LINK_FILTER_OPTIONS.map((opt) => (
            <Chip
              key={opt.id}
              label={opt.label}
              selected={draft.linkPresence === opt.id}
              onPress={() => setLinkPresence(opt.id)}
            />
          ))}
        </View>
      </FilterSheetBlock>

      <FilterSheetBlock
        sectionId="reconciled"
        title="Reconciled Marked"
        hasValue={draft.reconciled !== 'any'}
        onClear={() => patch({ reconciled: 'any' })}
        highlighted={highlightSectionId === 'reconciled'}
        showDivider
        onMeasureY={onMeasureY}
      >
        <View style={styles.chipRow}>
          {RECONCILED_FILTER_OPTIONS.map((opt) => (
            <Chip
              key={opt.id}
              label={opt.label}
              selected={draft.reconciled === opt.id}
              onPress={() => setReconciled(opt.id)}
            />
          ))}
        </View>
      </FilterSheetBlock>

      <FilterSheetBlock
        sectionId="attachment"
        title="Attachment"
        hasValue={draft.attachmentPresence !== 'any'}
        onClear={() => patch({ attachmentPresence: 'any' })}
        highlighted={highlightSectionId === 'attachment'}
        showDivider
        onMeasureY={onMeasureY}
      >
        <View style={styles.chipRow}>
          {ATTACHMENT_FILTER_OPTIONS.map((opt) => (
            <Chip
              key={opt.id}
              label={opt.label}
              selected={draft.attachmentPresence === opt.id}
              onPress={() => setAttachmentPresence(opt.id)}
            />
          ))}
        </View>
      </FilterSheetBlock>

      <FilterSheetBlock
        sectionId="source"
        title="Source"
        hasValue={draft.statuses.length > 0}
        onClear={() => patch({ statuses: [] })}
        highlighted={highlightSectionId === 'source'}
        showDivider={false}
        onMeasureY={onMeasureY}
      >
        <View style={styles.chipRow}>
          {STATUS_FILTER_OPTIONS.map((opt) => (
            <SourceChip
              key={opt.id}
              status={opt.id}
              label={opt.label}
              selected={draft.statuses.includes(opt.id)}
              onPress={() =>
                patch({ statuses: toggleStatus(draft.statuses, opt.id) })
              }
            />
          ))}
        </View>
      </FilterSheetBlock>
    </CenteredOverlay>

    <ActionOptionSheet
      visible={jumpOpen}
      title="Go to section"
      options={filterSheetJumpSections(showCashbackFilter).map((s) => ({
        key: s.id,
        label: s.label,
      }))}
      onDismiss={() => setJumpOpen(false)}
      onSelect={jumpToSection}
    />

    {/* One calculator for Min/Max — same host pattern as AccountForm. */}
    <AmountCalculator
      visible={calcField != null}
      seedValue={calcField === 'max' ? maxText : minText}
      amountDisplayFormat={amountDisplayFormat}
      currencySymbol={currencySymbol}
      onConfirm={(next) => {
        if (calcField === 'min') setMinText(next);
        else if (calcField === 'max') setMaxText(next);
        setCalcField(null);
      }}
      onDiscard={() => setCalcField(null)}
    />
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: colors.surface,
    borderColor: colors.strokeStrong,
  },
  header: {
    marginBottom: space[4],
  },
  titlePress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    marginBottom: space[12],
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
  },
  searchField: {
    flex: 1,
    minWidth: 0,
    marginBottom: 0,
  },
  clearAllChip: {
    flexShrink: 0,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: space[14],
    marginBottom: space[8],
  },
  sectionTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  subSectionTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: space[6],
  },
  chipFlowSection: {
    marginTop: space[10],
  },
  sectionClear: {
    padding: space[2],
  },
  sectionDivider: {
    height: StyleSheet.hairlineWidth * 2,
    backgroundColor: colors.dividerSoft,
    marginTop: space[14],
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[8],
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    paddingVertical: space[8],
    paddingHorizontal: space[12],
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    maxWidth: '100%',
  },
  sourceChip: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
  },
  sourceManual: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
  },
  chipSelected: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryInk,
  },
  chipEmoji: {
    fontSize: fontSize.sm,
  },
  chipLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textSoft,
  },
  chipLabelSelected: {
    color: colors.primaryInk,
    fontFamily: fonts.semibold,
  },
  hint: {
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    paddingVertical: space[4],
  },
  dateRow: {
    flexDirection: 'row',
    gap: space[10],
  },
  dateHalf: {
    flex: 1,
    minWidth: 0,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[10],
  },
  amountField: {
    flex: 1,
    minWidth: 0,
  },
});
