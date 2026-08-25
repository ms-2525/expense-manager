/**
 * Transaction search filter bottom sheet (ticket 08a).
 * Draft edits until Apply; Cancel discards; Clear all + per-section ✕.
 */

import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import type { DateDisplayFormat } from '@/domain/dates';
import {
  parseAmountToMinor,
  type AmountDisplayFormat,
  minorToAmountInput,
} from '@/domain/money';
import {
  emptyTransactionSearchFilters,
  pruneSubcategoryIdsForCategories,
  type AttachmentPresenceFilter,
  type LinkPresenceFilter,
  type ReconciledFilter,
  type TransactionSearchFilters,
  type TransactionSearchStatus,
  type TransactionSearchTypeFilter,
} from '@/domain/transactions';
import { AmountCalculator } from '@/ui/components/AmountCalculator';
import { AmountField } from '@/ui/components/AmountField';
import { Button } from '@/ui/components/Button';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { DateField } from '@/ui/components/DateField';
import { Toggle } from '@/ui/components/Toggle';
import {
  TRANSACTION_SOURCE_ICON_SIZE,
  transactionSourceIcon,
} from '@/ui/components/transactionSourceIcon';
import {
  ATTACHMENT_FILTER_OPTIONS,
  LINK_FILTER_OPTIONS,
  RECONCILED_FILTER_OPTIONS,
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
  layout,
  radii,
  space,
} from '@/ui/theme/tokens';

/** Shared calculator target — same pattern as AccountForm opening/credit. */
type FilterAmountField = 'min' | 'max';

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
  const color = selected ? colors.primaryBright : colors.textSoft;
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
}: TransactionFilterSheetProps) {
  const [draft, setDraft] = useState<TransactionSearchFilters>(applied);
  const [minText, setMinText] = useState('');
  const [maxText, setMaxText] = useState('');
  const [calcField, setCalcField] = useState<FilterAmountField | null>(null);

  const subcategoryParentById = useMemo(() => {
    const m = new Map<string, string>();
    for (const s of subcategories) m.set(s.id, s.categoryId);
    return m;
  }, [subcategories]);

  const visibleSubs = useMemo(() => {
    if (draft.categoryIds.length === 0) return [];
    const parents = new Set(draft.categoryIds);
    return subcategories.filter((s) => parents.has(s.categoryId));
  }, [draft.categoryIds, subcategories]);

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
    if (!visible) {
      setCalcField(null);
      return;
    }
    setDraft(applied);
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
  }, [visible, applied, amountDisplayFormat]);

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

  return (
    <>
    <CenteredOverlay
      visible={visible}
      onDismiss={onDismiss}
      motionVariant="sheet"
      cardStyle={styles.card}
      bodyStyle={styles.body}
      footer={
        <View style={styles.footer}>
          <Button
            label="Cancel"
            variant="warning"
            onPress={onDismiss}
            style={styles.footerBtn}
          />
          <Button
            label="Apply"
            variant="success"
            onPress={handleApply}
            style={styles.footerBtn}
          />
        </View>
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>Filters</Text>
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel="Clear all filters"
          onPress={handleClearAll}
          style={styles.clearAllBtn}
        >
          <Text style={styles.clearAllText}>Clear all</Text>
        </AppPressable>
      </View>

      <SectionTitle
        title="Transaction type"
        hasValue={draft.types.length > 0}
        onClear={() => patch({ types: [] })}
      />
      <View style={styles.chipRow}>
        {TYPE_FILTER_OPTIONS.map((opt) => (
          <Chip
            key={opt.id}
            label={`${opt.glyph} ${opt.label}`}
            selected={draft.types.includes(opt.id)}
            onPress={() => patch({ types: toggleType(draft.types, opt.id) })}
          />
        ))}
      </View>

      <SectionTitle
        title="Time frame"
        hasValue={Boolean(draft.startDateIso || draft.endDateIso)}
        onClear={() => patch({ startDateIso: null, endDateIso: null })}
      />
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

      <SectionTitle
        title="Account"
        hasValue={draft.accountIds.length > 0}
        onClear={() => patch({ accountIds: [] })}
      />
      <View style={styles.chipRow}>
        {accounts.map((opt) => (
          <Chip
            key={opt.id}
            label={opt.label}
            emoji={opt.emoji}
            selected={draft.accountIds.includes(opt.id)}
            onPress={() =>
              patch({ accountIds: toggleId(draft.accountIds, opt.id) })
            }
          />
        ))}
        {accounts.length === 0 ? (
          <Text style={styles.hint}>No accounts</Text>
        ) : null}
      </View>

      <View style={styles.archiveToggleRow}>
        <View style={styles.archiveToggleCopy}>
          <Text style={styles.archiveToggleTitle}>Hide archived accounts</Text>
          <Text style={styles.archiveToggleHint}>
            History includes them unless this is on
          </Text>
        </View>
        <Toggle
          value={draft.hideArchivedAccounts}
          onValueChange={(hideArchivedAccounts) =>
            patch({ hideArchivedAccounts })
          }
        />
      </View>

      <SectionTitle
        title="Category"
        hasValue={draft.categoryIds.length > 0}
        onClear={() => patch({ categoryIds: [], subcategoryIds: [] })}
      />
      <ChipFlowSections
        options={categories}
        selectedIds={draft.categoryIds}
        onToggle={(id) =>
          patch({
            categoryIds: toggleId(draft.categoryIds, id),
          })
        }
      />

      <SectionTitle
        title="Subcategory"
        hasValue={draft.subcategoryIds.length > 0}
        onClear={() => patch({ subcategoryIds: [] })}
      />
      {draft.categoryIds.length === 0 ? (
        <Text style={styles.hint}>Pick a category first</Text>
      ) : visibleSubs.length === 0 ? (
        <Text style={styles.hint}>No subcategories for selection</Text>
      ) : (
        <ChipFlowSections
          options={visibleSubs}
          selectedIds={draft.subcategoryIds}
          onToggle={(id) =>
            patch({
              subcategoryIds: toggleId(draft.subcategoryIds, id),
            })
          }
        />
      )}

      <SectionTitle
        title="Payee"
        hasValue={draft.payeeIds.length > 0}
        onClear={() => patch({ payeeIds: [] })}
      />
      <View style={styles.chipRow}>
        {payees.map((opt) => (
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

      <SectionTitle
        title="Payment mode"
        hasValue={draft.paymentModeIds.length > 0}
        onClear={() => patch({ paymentModeIds: [] })}
      />
      <View style={styles.chipRow}>
        {paymentModes.map((opt) => (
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

      <SectionTitle
        title="Tags"
        hasValue={draft.tagIds.length > 0}
        onClear={() => patch({ tagIds: [] })}
      />
      <View style={styles.chipRow}>
        {tags.map((opt) => (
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

      <SectionTitle
        title="Amount"
        hasValue={Boolean(minText.trim() || maxText.trim())}
        onClear={() => {
          setMinText('');
          setMaxText('');
          patch({ minAmountMinor: null, maxAmountMinor: null });
        }}
      />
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

      <SectionTitle
        title="Link"
        hasValue={draft.linkPresence !== 'any'}
        onClear={() => patch({ linkPresence: 'any' })}
      />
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

      <SectionTitle
        title="Reconciled Marked"
        hasValue={draft.reconciled !== 'any'}
        onClear={() => patch({ reconciled: 'any' })}
      />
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

      <SectionTitle
        title="Attachment"
        hasValue={draft.attachmentPresence !== 'any'}
        onClear={() => patch({ attachmentPresence: 'any' })}
      />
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

      <SectionTitle
        title="Source"
        hasValue={draft.statuses.length > 0}
        onClear={() => patch({ statuses: [] })}
      />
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
    </CenteredOverlay>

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
  /** Match selectSheetStyles / MasterEditorModal body padding. */
  body: {
    paddingTop: space[16],
    paddingBottom: space[16],
    paddingHorizontal: layout.screenHorizontalPadding,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: space[4],
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
  },
  clearAllBtn: {
    paddingVertical: space[6],
    paddingHorizontal: space[8],
  },
  clearAllText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.primaryBright,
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
    borderColor: colors.primaryBright,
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
    color: colors.primaryBright,
    fontFamily: fonts.semibold,
  },
  archiveToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    marginTop: space[12],
    marginBottom: space[8],
  },
  archiveToggleCopy: { flex: 1 },
  archiveToggleTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  archiveToggleHint: {
    marginTop: 2,
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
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
  /** Same soft Cancel · Apply row as MasterEditorModal — sticky via overlay footer. */
  footer: {
    flexDirection: 'row',
    gap: space[10],
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[12],
    paddingBottom: space[14],
  },
  footerBtn: {
    flex: 1,
  },
});
