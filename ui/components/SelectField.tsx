/**
 * Single-line select field: shows the current value; tap opens a centered sheet.
 */

import { Ionicons } from '@expo/vector-icons';
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
} from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { matchesSearchQuery } from '@/domain/transactions';
import { AppPressable } from '@/ui/components/AppPressable';

import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { CreditCardBadge } from '@/ui/components/CreditCardBadge';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { fieldStyles } from '@/ui/components/fieldStyles';
import { SearchQueryField } from '@/ui/components/SearchQueryField';
import {
  SelectSheetTitle,
  selectSheetListMaxHeight,
  selectSheetStyles,
} from '@/ui/components/selectSheetStyles';
import { useReopenSheetAfterManageGear } from '@/ui/hooks/useReopenSheetAfterManageGear';
import { type OverlayMotionVariant } from '@/ui/motion';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  radii,
  settingsSectionAccents,
  space,
} from '@/ui/theme/tokens';

/**
 * Optional per-option sheet row chrome (idle + selected).
 * Matches `moneyFlow` / type chips: soft fill when selected, solid label/border.
 */
export type SelectOptionRowAccent = {
  solid: string;
  soft: string;
  border: string;
  /** Idle fill; defaults to transparent (card shows through). */
  idleBackground?: string;
};

export type SelectOptionBadgeTone = 'orange' | 'purple';

export type SelectOption = {
  value: string;
  label: string;
  /**
   * When true, the sheet row shows a credit-card icon marker
   * (credit-card behaviour on).
   */
  isCreditCard?: boolean;
  /**
   * Compact trailing pill (Inv on categories; Bill on Cards hub trackers).
   */
  badgeLabel?: string;
  /** Inv stays orange (default). Tracker **Bill** is purple. */
  badgeTone?: SelectOptionBadgeTone;
  /**
   * When set, idle + selected rows use this accent instead of primary blue.
   * (e.g. type picker Expense/Income/Transfer.)
   */
  rowAccent?: SelectOptionRowAccent;
  /**
   * Non-tappable group label (e.g. account type). Stamp the same header on
   * every option in a group; the sheet shows it once when the value changes.
   * Hidden while the user is searching (flat match list).
   */
  sectionHeader?: string;
  /**
   * Extra search haystack (not shown). Payee aliases: type APL, find Amazon.
   */
  searchText?: string;
};

type SelectFieldProps = {
  label?: string;
  hint?: string;
  required?: boolean;
  options: SelectOption[];
  value: string | null;
  onChange: (value: string | null) => void;
  /** Placeholder when nothing selected. */
  placeholder?: string;
  allowNone?: boolean;
  noneLabel?: string;
  /**
   * Form busy / non-interactive + greyed well/value (e.g. while saving).
   */
  disabled?: boolean;
  /**
   * Detail / non-editable: no interaction, but **same value color** as the
   * form (`fieldStyles.valueText` / textPrimary). Empty placeholder stays muted.
   */
  readOnly?: boolean;
  sheetTitle?: string;
  /** Show search when option count ≥ this. */
  searchThreshold?: number;
  /** Settings gear on the title line (master pickers). */
  onGearPress?: () => void;
  gearAccessibilityLabel?: string;
  /** Leading title action immediately left of the gear (generic). */
  onLeadingPress?: () => void;
  leadingIcon?: ComponentProps<typeof Ionicons>['name'];
  leadingAccessibilityLabel?: string;
  /**
   * Hide FieldLabel — parent owns the title (e.g. Category · Subcategory pair box).
   */
  hideLabel?: boolean;
  /**
   * Flat row for stacking inside a shared bordered card (no own border/radius).
   */
  embedded?: boolean;
  /** Drop bottom margin (parent owns field-to-field spacing). */
  dense?: boolean;
  /** Overlay enter/exit — default sheet (slide up). */
  motionVariant?: OverlayMotionVariant;
  /**
   * Bump this value to open the sheet from outside (e.g. after picking a
   * parent category that has subcategories). Ignored while disabled.
   */
  openRequestId?: number;
  /**
   * Backdrop / back dismiss without choosing a row (not called after a pick).
   * Used by guided add-entry to stop the auto-open chain.
   */
  onDismissWithoutSelection?: () => void;
  /**
   * Sheet only — no closed field chrome (hero / external trigger).
   */
  hideClosedField?: boolean;
  /**
   * Allow long master names to wrap (transaction form body). Default single line.
   */
  wrapValue?: boolean;
  /**
   * Closed-value text color for the whole label (legacy / simple).
   * Prefer `valueAccent` when only a trailing part should be coloured.
   */
  valueColor?: string;
  /**
   * Trailing accent after the selected label (e.g. cashback signed amount).
   * Renders as ` ·  {text}` in `color` when a value is selected.
   */
  valueAccent?: { text: string; color: string };
  /**
   * Closed-value text override (e.g. Cashback % well `5%*0.25` while the
   * sheet rows stay plain `5%`). Sheet rows always use `option.label`.
   */
  closedValueLabel?: string;
  /**
   * Override CenteredOverlay card chrome (e.g. match transaction page canvas).
   */
  sheetCardStyle?: StyleProp<ViewStyle>;
};

export function SelectField({
  label = '',
  hint,
  required = false,
  options,
  value,
  onChange,
  placeholder = 'Select…',
  allowNone = false,
  noneLabel = 'None',
  disabled = false,
  readOnly = false,
  sheetTitle = 'Choose',
  searchThreshold = 8,
  onGearPress,
  gearAccessibilityLabel,
  onLeadingPress,
  leadingIcon,
  leadingAccessibilityLabel,
  hideLabel = false,
  embedded = false,
  dense = false,
  motionVariant = 'sheet',
  openRequestId,
  onDismissWithoutSelection,
  hideClosedField = false,
  wrapValue = false,
  valueColor,
  valueAccent,
  closedValueLabel,
  sheetCardStyle,
}: SelectFieldProps) {
  const { height: windowHeight } = useWindowDimensions();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [search, setSearch] = useState('');
  /** No sheet / no chevron. `disabled` greys; `readOnly` keeps form value color. */
  const locked = disabled || readOnly;
  const muteChrome = disabled && !readOnly;

  const selected = useMemo(
    () => (value == null ? null : options.find((o) => o.value === value) ?? null),
    [options, value],
  );

  const isSearching = search.trim().length > 0;

  const filtered = useMemo(() => {
    if (!isSearching) return options;
    return options.filter((o) =>
      matchesSearchQuery(
        search,
        o.searchText ? `${o.label} ${o.searchText}` : o.label,
      ),
    );
  }, [options, search, isSearching]);

  const showSearch = options.length >= searchThreshold;

  const listMaxHeight = useMemo(() => {
    // Size from the unfiltered list so typing search does not resize the card.
    let headerCount = 0;
    const seen = new Set<string>();
    for (const o of options) {
      if (o.sectionHeader && !seen.has(o.sectionHeader)) {
        seen.add(o.sectionHeader);
        headerCount += 1;
      }
    }
    const count = options.length + headerCount + (allowNone ? 1 : 0);
    return selectSheetListMaxHeight(count, windowHeight);
  }, [options, allowNone, windowHeight]);

  const openSheet = useCallback(() => {
    if (locked) return;
    setSearch('');
    setSheetOpen(true);
  }, [locked]);

  const closeSheet = useCallback(() => {
    setSheetOpen(false);
  }, []);

  const { pressSheetGear } = useReopenSheetAfterManageGear(
    openSheet,
    closeSheet,
  );

  const prevOpenRequestId = useRef(openRequestId);
  useEffect(() => {
    if (openRequestId == null || openRequestId < 1) return;
    if (prevOpenRequestId.current === openRequestId) return;
    prevOpenRequestId.current = openRequestId;
    openSheet();
  }, [openRequestId, openSheet]);

  function pick(next: string | null) {
    onChange(next);
    setSheetOpen(false);
  }

  function dismissWithoutSelection() {
    setSheetOpen(false);
    onDismissWithoutSelection?.();
  }

  function onOpenSheetGearPress() {
    if (!onGearPress) return;
    pressSheetGear(onGearPress);
  }

  const displayText =
    value != null && closedValueLabel != null
      ? closedValueLabel
      : selected?.label ?? (value == null && allowNone ? noneLabel : null);
  const hasValue = displayText != null;
  const a11yLabel = label || sheetTitle;
  const a11yValue =
    hasValue && valueAccent
      ? `${displayText} · ${valueAccent.text}`
      : hasValue
        ? displayText
        : placeholder;

  return (
    <View
      style={[
        !hideClosedField && fieldStyles.wrap,
        !hideClosedField && dense && fieldStyles.wrapDense,
      ]}
    >
      {!hideClosedField ? (
        <>
          {!hideLabel && label ? (
            <FieldLabel
              label={label}
              hint={hint}
              required={required}
              onGearPress={onGearPress}
              gearAccessibilityLabel={gearAccessibilityLabel}
              onLeadingPress={onLeadingPress}
              leadingIcon={leadingIcon}
              leadingAccessibilityLabel={leadingAccessibilityLabel}
            />
          ) : null}
          <AppPressable
            accessibilityRole="button"
            accessibilityState={{ disabled: locked, expanded: sheetOpen }}
            accessibilityLabel={`${a11yLabel}: ${a11yValue}`}
            disabled={locked}
            onPress={openSheet}
            style={[
              fieldStyles.shell,
              // One-line min height; grow when value wraps (no maxHeight).
              wrapValue && styles.shellExpand,
              embedded && styles.fieldEmbedded,
              muteChrome &&
                (embedded
                  ? styles.fieldEmbeddedDisabled
                  : styles.fieldDisabled),
            ]}
          >
            <View
              style={[styles.fieldMain, wrapValue && styles.fieldMainExpand]}
            >
              {hasValue && valueAccent ? (
                <Text
                  style={[
                    wrapValue
                      ? fieldStyles.valueTextWrap
                      : fieldStyles.valueTextFlex,
                    muteChrome && fieldStyles.valueMuted,
                    valueColor ? { color: valueColor } : null,
                  ]}
                  {...(wrapValue ? null : { numberOfLines: 1 })}
                >
                  {displayText}
                  <Text style={{ color: valueAccent.color }}>
                    {`  ·  ${valueAccent.text}`}
                  </Text>
                </Text>
              ) : (
                <Text
                  style={[
                    wrapValue
                      ? fieldStyles.valueTextWrap
                      : fieldStyles.valueTextFlex,
                    !hasValue && fieldStyles.valueMuted,
                    muteChrome && fieldStyles.valueMuted,
                    hasValue && valueColor ? { color: valueColor } : null,
                  ]}
                  {...(wrapValue ? null : { numberOfLines: 1 })}
                >
                  {hasValue ? displayText : placeholder}
                </Text>
              )}
              {selected?.badgeLabel ? (
                <View style={styles.closedTrailing}>
                  <Text
                    style={[
                      styles.closedBadge,
                      selectOptionBadgeToneStyle(selected.badgeTone),
                    ]}
                  >
                    {selected.badgeLabel}
                  </Text>
                </View>
              ) : null}
              {selected?.isCreditCard && !selected.badgeLabel ? (
                <View style={styles.closedTrailing}>
                  <CreditCardBadge />
                </View>
              ) : null}
            </View>
            {!locked ? (
              <Ionicons
                name="chevron-down"
                size={iconSize.chevron}
                color={colors.textMuted}
                style={[styles.chevron, wrapValue && styles.chevronExpand]}
              />
            ) : null}
          </AppPressable>
        </>
      ) : null}

      <CenteredOverlay
        visible={sheetOpen}
        onDismiss={dismissWithoutSelection}
        bodyStyle={selectSheetStyles.sheet}
        cardStyle={sheetCardStyle}
        motionVariant={motionVariant}
      >
        <SelectSheetTitle
          title={sheetTitle}
          onGearPress={onGearPress ? onOpenSheetGearPress : undefined}
          gearAccessibilityLabel={gearAccessibilityLabel}
        />
        {showSearch ? (
          <SearchQueryField
            value={search}
            onChangeText={setSearch}
            autoFocus={false}
          />
        ) : null}
        <ScrollView
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
          showsVerticalScrollIndicator
          // Full-bleed list: indicator flush to card right (see selectSheetStyles).
          style={[
            styles.sheetList,
            selectSheetStyles.sheetListBleed,
            { maxHeight: listMaxHeight },
          ]}
          contentContainerStyle={selectSheetStyles.sheetListContent}
        >
          {allowNone ? (
            <SheetRow
              label={noneLabel}
              selected={value == null}
              isCreditCard={false}
              onPress={() => pick(null)}
            />
          ) : null}
          {filtered.map((opt, index) => {
            const prevHeader =
              index > 0 ? filtered[index - 1]?.sectionHeader : undefined;
            const showSectionHeader =
              !isSearching &&
              !!opt.sectionHeader &&
              opt.sectionHeader !== prevHeader;
            return (
              <Fragment key={opt.value}>
                {showSectionHeader ? (
                  <Text
                    style={styles.sectionHeader}
                    accessibilityRole="header"
                  >
                    {opt.sectionHeader}
                  </Text>
                ) : null}
                <SheetRow
                  label={opt.label}
                  selected={value === opt.value}
                  isCreditCard={!!opt.isCreditCard}
                  badgeLabel={opt.badgeLabel}
                  badgeTone={opt.badgeTone}
                  rowAccent={opt.rowAccent}
                  onPress={() => pick(opt.value)}
                />
              </Fragment>
            );
          })}
          {filtered.length === 0 ? (
            <Text style={styles.emptySearch}>No matches</Text>
          ) : null}
        </ScrollView>
      </CenteredOverlay>
    </View>
  );
}

function selectOptionBadgeToneStyle(tone: SelectOptionBadgeTone | undefined) {
  if (tone !== 'purple') return null;
  return {
    color: colors.accentPurple,
    backgroundColor: colors.accentPurpleSoft,
    borderColor: settingsSectionAccents.intelligence.border,
  };
}

function SheetRow({
  label,
  selected,
  isCreditCard,
  badgeLabel,
  badgeTone,
  rowAccent,
  onPress,
}: {
  label: string;
  selected: boolean;
  isCreditCard: boolean;
  badgeLabel?: string;
  badgeTone?: SelectOptionBadgeTone;
  rowAccent?: SelectOptionRowAccent;
  onPress: () => void;
}) {
  const accentChrome = rowAccent
    ? {
        backgroundColor: selected
          ? rowAccent.soft
          : (rowAccent.idleBackground ?? undefined),
        borderColor: rowAccent.border,
        borderWidth: selected ? 1.5 : 1,
      }
    : null;
  const accentLabelColor = rowAccent?.solid;
  const checkColor = accentLabelColor ?? colors.primaryInk;
  const a11yBits = [
    label,
    isCreditCard ? 'credit card behaviour on' : null,
    badgeLabel ? badgeLabel : null,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={a11yBits}
      onPress={onPress}
      style={({ pressed }) => [
        styles.sheetRow,
        accentChrome,
        selected && !rowAccent ? styles.sheetRowSelected : null,
        pressed && styles.pressed,
      ]}
    >
      <Text
        style={[
          styles.sheetRowLabel,
          accentLabelColor != null ? { color: accentLabelColor } : null,
          selected && !rowAccent ? styles.sheetRowLabelSelected : null,
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
      <View style={styles.sheetRowEnd}>
        {selected ? (
          <Ionicons
            name="checkmark"
            size={iconSize.chevron}
            color={checkColor}
            style={styles.selectedCheck}
          />
        ) : (
          <View style={styles.selectedCheckSpacer} />
        )}
        {badgeLabel ? (
          <Text
            style={[styles.optionBadge, selectOptionBadgeToneStyle(badgeTone)]}
          >
            {badgeLabel}
          </Text>
        ) : null}
        {isCreditCard ? <CreditCardBadge /> : null}
      </View>
    </AppPressable>
  );
}

const styles = StyleSheet.create({
  fieldEmbedded: {
    borderWidth: 0,
    borderRadius: 0,
    backgroundColor: 'transparent',
  },
  /** Standalone disabled: greyer well so it still reads on type wash. */
  fieldDisabled: {
    opacity: 1,
    backgroundColor: colors.sheetDropdownVeil,
    borderColor: colors.whiteA08,
  },
  fieldEmbeddedDisabled: {
    opacity: 1,
    backgroundColor: colors.sheetDropdownBg,
  },
  /**
   * Allow shell height to grow with wrapped value text.
   * minHeight still comes from fieldStyles.shell (one-line floor).
   */
  shellExpand: {
    alignItems: 'flex-start',
    height: undefined,
    maxHeight: undefined,
  },
  fieldMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minWidth: 0,
  },
  fieldMainExpand: {
    alignItems: 'flex-start',
  },
  chevron: {
    marginLeft: space[8],
  },
  /** Keep chevron on the first line when value wraps. */
  chevronExpand: {
    marginTop: space[14],
  },
  chevronSpacer: {
    width: 18,
    marginLeft: space[8],
  },
  sheetList: {
    // Overridden at runtime via selectSheetListMaxHeight (grows with options).
    maxHeight: 360,
  },
  /** Simple non-tappable group label (account type, …). */
  sectionHeader: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginTop: space[10],
    marginBottom: space[4],
    paddingHorizontal: space[4],
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[10],
    /** Trial: 1px tighter than space[14] top/bottom for denser option lists. */
    paddingVertical: space[14] - 1,
    paddingHorizontal: space[12],
    borderRadius: radii.md,
    marginBottom: space[4],
    borderWidth: 1,
    borderColor: colors.strokeStrong,
  },
  sheetRowSelected: {
    backgroundColor: colors.primaryA32,
    borderWidth: 1.5,
    borderColor: colors.primaryInk,
  },
  sheetRowLabel: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: fontSize.input,
    color: colors.textSoft,
  },
  sheetRowLabelSelected: {
    color: colors.primaryInk,
  },
  /** Inv (and similar) pill in the picker sheet — larger than body xs for scan. */
  optionBadge: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    letterSpacing: 0.3,
    color: colors.accentOrange,
    backgroundColor: colors.accentOrangeSoft,
    paddingHorizontal: space[8],
    paddingVertical: space[4],
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.orangeA45,
    overflow: 'hidden',
    flexShrink: 0,
  },
  /**
   * Trailing badge/CC on the closed field. `alignSelf: 'center'` keeps the
   * chip vertically centered even when `wrapValue` forces fieldMain to
   * `alignItems: 'flex-start'` (otherwise Inv sits above the value text).
   */
  closedTrailing: {
    flexShrink: 0,
    alignSelf: 'center',
  },
  /** Same pill chrome as sheet optionBadge (Inv on category field). */
  closedBadge: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    letterSpacing: 0.3,
    color: colors.accentOrange,
    backgroundColor: colors.accentOrangeSoft,
    paddingHorizontal: space[8],
    paddingVertical: space[4],
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.orangeA45,
    overflow: 'hidden',
  },
  /**
   * Check (or 20px slot) first, then Bill / Inv / card mark so the mark
   * sits on the right edge instead of leaving a hole after the icon.
   */
  sheetRowEnd: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    flexShrink: 0,
  },
  selectedCheck: {
    width: iconSize.chevron,
  },
  selectedCheckSpacer: {
    width: iconSize.chevron,
  },
  emptySearch: {
    fontFamily: fonts.regular,
    fontSize: fontSize.base,
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: space[20],
  },
  pressed: {
    opacity: 0.85,
  },
});
