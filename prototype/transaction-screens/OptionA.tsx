/**
 * Option A — Final prototype structure.
 *
 * Hero only = special spreadsheet (amount · date/time · account).
 * Everything below = same outer well + inner field shells, even spacing.
 */

import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { FieldLabel } from '@/ui/components/FieldLabel';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  radii,
  space,
} from '@/ui/theme/tokens';

import type { PrototypeAttachment } from './sampleData';
import {
  FieldBlock,
  flowFor,
  ProtoScroll,
  PrototypeShell,
  TagWrap,
  TypePills,
  usePrototypeMode,
  WrapValue,
  shared,
} from './shared';

/** Vertical rhythm between body groups (non-hero). */
const GROUP_GAP = space[12];

/**
 * Hero cell — UI is a plain View (unchanged).
 * Optional full-cell press layer sits on top; does not affect layout/chrome.
 */
function TableCell({
  label,
  required,
  children,
  style,
  lastCol,
  lastRow,
  centerLabel,
  accessibilityLabel,
  onPress,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  lastCol?: boolean;
  lastRow?: boolean;
  centerLabel?: boolean;
  accessibilityLabel?: string;
  onPress?: () => void;
}) {
  return (
    <View
      style={[
        a.cell,
        !lastCol && a.cellBorderRight,
        !lastRow && a.cellBorderBottom,
        style,
      ]}
    >
      <View
        pointerEvents="none"
        style={centerLabel ? a.labelCenterWrap : undefined}
      >
        <FieldLabel label={label} required={required} />
      </View>
      <View pointerEvents="none">{children}</View>
      {onPress ? (
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel ?? label}
          onPress={onPress}
          style={a.heroHit}
        />
      ) : null}
    </View>
  );
}

function IconValue({
  emoji,
  value,
  valueStyle,
  dropdown = false,
  /**
   * Body fields only — live app value type (Manrope Medium 16).
   * Hero keeps default WrapValue look (do not pass true).
   */
  matchLiveField = false,
}: {
  emoji?: string | null;
  value: string;
  valueStyle?: StyleProp<TextStyle>;
  /** Select chevron on edit/add (end of row). */
  dropdown?: boolean;
  matchLiveField?: boolean;
}) {
  const glyph = emoji?.trim() ? emoji.trim() : null;
  return (
    <View style={a.iconValueRow}>
      <View style={[shared.valueWithEmoji, a.iconValueMiddle]}>
        {glyph ? <Text style={shared.valueEmoji}>{glyph}</Text> : null}
        {matchLiveField ? (
          <Text
            style={[
              shared.valueFlex,
              a.liveFieldValue,
              !value.trim() && a.liveFieldValueMuted,
              valueStyle,
            ]}
          >
            {value.trim() || '—'}
          </Text>
        ) : (
          <WrapValue style={[shared.valueFlex, valueStyle]}>{value}</WrapValue>
        )}
      </View>
      {dropdown ? (
        <Ionicons
          name="chevron-down"
          size={18}
          color={colors.textMuted}
          style={a.rowChevron}
        />
      ) : null}
    </View>
  );
}

/** Outer group container — identical for every non-hero block. */
function FieldGroup({ children }: { children: ReactNode }) {
  return <View style={a.group}>{children}</View>;
}

function attachmentGlyph(
  kind: PrototypeAttachment['kind'],
): keyof typeof Ionicons.glyphMap {
  if (kind === 'image') return 'image-outline';
  if (kind === 'pdf') return 'document-text-outline';
  return 'attach-outline';
}

function AttachmentsBlock({
  items,
  isReadOnly,
  onRemove,
}: {
  items: PrototypeAttachment[];
  isReadOnly: boolean;
  onRemove: (id: string) => void;
}) {
  return (
    <View style={shared.fieldBlock}>
      <FieldLabel
        label="Attachments"
        hint={items.length === 0 ? 'none' : `${items.length}`}
      />
      <View style={shared.fieldWell}>
        {items.length === 0 ? (
          <Text style={a.attachEmpty}>
            {isReadOnly ? 'No files attached' : 'Tap to add photo, PDF, or file'}
          </Text>
        ) : (
          <View style={a.attachRow}>
            {items.map((item) => (
              <View key={item.id} style={a.attachChip}>
                <Ionicons
                  name={attachmentGlyph(item.kind)}
                  size={iconSize.tags}
                  color={colors.primaryBright}
                />
                <Text style={a.attachName}>{item.name}</Text>
                {!isReadOnly ? (
                  <AppPressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${item.name}`}
                    onPress={() => onRemove(item.id)}
                    hitSlop={8}
                    style={a.attachRemove}
                  >
                    <Ionicons
                      name="close"
                      size={14}
                      color={colors.textPrimary}
                    />
                  </AppPressable>
                ) : null}
              </View>
            ))}
            {!isReadOnly ? (
              <View style={[a.attachChip, a.attachAdd]}>
                <Ionicons
                  name="add-outline"
                  size={iconSize.tags}
                  color={colors.textMuted}
                />
                <Text style={a.attachAddText}>Add</Text>
              </View>
            ) : null}
          </View>
        )}
      </View>
    </View>
  );
}

function SmsBlock({
  body,
  showRemove,
  onRemove,
}: {
  body: string;
  showRemove: boolean;
  onRemove: () => void;
}) {
  return (
    <View style={shared.fieldBlock}>
      <FieldLabel label="SMS" />
      <View style={[shared.fieldWell, a.smsWell]}>
        <Text style={a.smsBody}>{body}</Text>
        {showRemove ? (
          <AppPressable
            onPress={onRemove}
            accessibilityRole="button"
            accessibilityLabel="Remove SMS from transaction"
            style={({ pressed }) => [
              a.removeSmsBtn,
              pressed && a.removeSmsBtnPressed,
            ]}
          >
            <Text style={a.removeSmsText}>Remove SMS</Text>
          </AppPressable>
        ) : null}
      </View>
    </View>
  );
}

function ReconciledBlock({
  value,
  readOnly,
  onChange,
}: {
  value: boolean;
  readOnly: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <View style={a.reconcileRow}>
      <View style={a.reconcileTitle}>
        <FieldLabel label="Reconciled" />
      </View>
      <AppPressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: value, disabled: readOnly }}
        disabled={readOnly}
        onPress={() => onChange(!value)}
        style={a.checkboxHit}
        hitSlop={8}
      >
        <View style={[a.checkbox, value && a.checkboxOn]}>
          {value ? (
            <Ionicons name="checkmark" size={16} color={colors.textPrimary} />
          ) : null}
        </View>
      </AppPressable>
    </View>
  );
}

/** Live-app pair: one title “Category · Subcategory”, one chrome, two value rows. */
function CategorySubPair({
  categoryLabel,
  categoryIcon,
  subcategoryLabel,
  subcategoryIcon,
  showDropdown,
}: {
  categoryLabel: string;
  categoryIcon: string;
  subcategoryLabel: string;
  subcategoryIcon: string;
  showDropdown: boolean;
}) {
  return (
    <View style={shared.fieldBlock}>
      <FieldLabel label="Category" pairLabel="Subcategory" required />
      <View style={a.pairChrome}>
        <View style={a.pairRow}>
          <IconValue
            emoji={categoryIcon}
            value={categoryLabel}
            dropdown={showDropdown}
            matchLiveField
          />
        </View>
        <View style={a.pairDivider} />
        <View style={a.pairRow}>
          <IconValue
            emoji={subcategoryIcon}
            value={subcategoryLabel}
            dropdown={showDropdown}
            matchLiveField
          />
        </View>
      </View>
    </View>
  );
}

export function OptionA() {
  const { mode, sample, isReadOnly, showFooter, ModeBar } = usePrototypeMode();
  const flow = flowFor(sample);

  const [smsBody, setSmsBody] = useState(sample.smsSnippet);
  const [attachments, setAttachments] = useState(sample.attachments);
  const [reconciled, setReconciled] = useState(sample.reconciled);

  useEffect(() => {
    setSmsBody(sample.smsSnippet);
    setAttachments(sample.attachments);
    setReconciled(sample.reconciled);
  }, [mode, sample]);

  const amount = sample.amountLabel
    ? `${sample.currencySymbol}${sample.amountLabel}`
    : '';
  const cashAmt = sample.cashbackAmountLabel.trim();
  const cashNegative =
    cashAmt.startsWith('-') || cashAmt.startsWith('−');
  const cashColor = cashAmt
    ? cashNegative
      ? colors.moneyNegative
      : colors.moneyPositive
    : undefined;

  return (
    <PrototypeShell
      tint={flow.screenTint}
      showFooter={showFooter}
      showDelete={mode === 'edit'}
    >
      {/* Type wash on stack title bar too (same recipe as body). */}
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: 'transparent' },
          headerShadowVisible: false,
          headerBackground: () => (
            <View style={a.headerWashRoot}>
              <View style={a.headerWashBase} />
              <View
                style={[a.headerWashTint, { backgroundColor: flow.screenTint }]}
              />
            </View>
          ),
        }}
      />
      <ProtoScroll showFooter={showFooter}>
        <ModeBar />
        <Text style={shared.note}>
          A · Final: hero spreadsheet only; all other fields share one well +
          shell chrome and even spacing.
        </Text>

        <Text style={a.metaLine}>
          {sample.displayId}
          {reconciled ? ' · Reconciled' : ''}
          {' · SMS core'}
        </Text>

        <TypePills type={sample.type} readOnly={isReadOnly} />

        {/* ── Hero (only special surface) ───────────────────────────── */}
        <View style={[a.hero, { borderColor: flow.border }]}>
          <View
            pointerEvents="none"
            style={[a.heroWash, { backgroundColor: flow.soft }]}
          />

          {/* Amount: one compact row — title · value · calculator (+ hit layer) */}
          <View style={[a.cell, a.cellBorderBottom, a.amountCell]}>
            <View pointerEvents="none" style={a.amountRowInner}>
              <Text style={a.amountLabel}>AMOUNT</Text>
              <Text style={a.amountRequired} accessibilityLabel="required">
                *
              </Text>
              <Text
                style={[
                  a.amountText,
                  { color: flow.solid },
                  !amount && a.amountEmpty,
                ]}
                numberOfLines={1}
              >
                {amount || `${sample.currencySymbol}0`}
              </Text>
              <Ionicons
                name="calculator-outline"
                size={iconSize.calculator}
                color={flow.solid}
                accessibilityElementsHidden
                importantForAccessibility="no"
              />
            </View>
            <AppPressable
              accessibilityRole="button"
              accessibilityLabel={`Amount ${amount || 'empty'}. Open calculator`}
              onPress={() => {
                /* prototype — opens calculator in live form */
              }}
              style={a.heroHit}
            />
          </View>

          <View style={a.tableRow}>
            <TableCell
              label="Date"
              required
              style={a.dateCell}
              lastCol={false}
              lastRow={false}
              accessibilityLabel={`Date ${sample.dateLabel}`}
              onPress={() => {
                /* prototype — opens date picker in live form */
              }}
            >
              <View style={a.whenRow}>
                <Ionicons
                  name="calendar-outline"
                  size={iconSize.calendar}
                  color={flow.solid}
                />
                <Text style={a.whenText} numberOfLines={1}>
                  {sample.dateLabel}
                </Text>
              </View>
            </TableCell>
            <TableCell
              label="Time"
              style={a.timeCell}
              lastCol
              lastRow={false}
              accessibilityLabel={`Time ${sample.timeLabel}`}
              onPress={() => {
                /* prototype — opens time picker in live form */
              }}
            >
              <View style={a.whenRow}>
                <Ionicons
                  name="time-outline"
                  size={iconSize.calendar}
                  color={flow.solid}
                />
                <Text style={a.whenText} numberOfLines={1}>
                  {sample.timeLabel}
                </Text>
              </View>
            </TableCell>
          </View>

          <TableCell
            label="Account"
            required
            lastCol
            lastRow={!sample.transferToLabel}
            accessibilityLabel={`Account ${sample.accountLabel}`}
            onPress={() => {
              /* prototype — opens account picker in live form */
            }}
          >
            <IconValue
              emoji={sample.accountIcon}
              value={sample.accountLabel}
              dropdown={!isReadOnly}
              valueStyle={a.heroValue}
            />
          </TableCell>

          {sample.transferToLabel ? (
            <TableCell
              label="To account"
              required
              lastCol
              lastRow
              accessibilityLabel={`To account ${sample.transferToLabel}`}
              onPress={() => {
                /* prototype — opens account picker in live form */
              }}
            >
              <IconValue
                emoji={sample.transferToIcon}
                value={sample.transferToLabel}
                dropdown={!isReadOnly}
                valueStyle={a.heroValue}
              />
            </TableCell>
          ) : null}
        </View>

        {/* ── Body groups: identical outer well + FieldBlock shells ── */}
        <FieldGroup>
          <CategorySubPair
            categoryLabel={sample.categoryLabel}
            categoryIcon={sample.categoryIcon}
            subcategoryLabel={sample.subcategoryLabel}
            subcategoryIcon={sample.subcategoryIcon}
            showDropdown={!isReadOnly}
          />
        </FieldGroup>

        <FieldGroup>
          <FieldBlock label="Remarks" value={sample.remarks} />
        </FieldGroup>

        <FieldGroup>
          <FieldBlock
            label="Payment mode"
            value={sample.paymentModeLabel}
            emoji={sample.paymentModeIcon}
            dropdown={!isReadOnly}
          />
          <FieldBlock
            label={sample.payeeFieldTitle}
            value={sample.payeeLabel}
            emoji={sample.payeeIcon}
            dropdown={!isReadOnly}
          />
          <View style={shared.fieldBlock}>
            <FieldLabel label="Tags" />
            <View style={shared.fieldWell}>
              <TagWrap tags={sample.tags} showAdd={!isReadOnly} />
            </View>
          </View>
        </FieldGroup>

        <FieldGroup>
          <FieldBlock
            label="Cashback %"
            value={
              sample.cashbackLabel
                ? cashAmt
                  ? `${sample.cashbackLabel}  ·  ${cashAmt}`
                  : sample.cashbackLabel
                : ''
            }
            valueColor={cashColor}
            dropdown={!isReadOnly}
          />
          {/* Add: CTA button. Detail/Edit: value field (no select chevron). */}
          {mode === 'add' ? (
            <View style={shared.fieldBlock}>
              <FieldLabel label="Link to another transaction" />
              <AppPressable
                accessibilityRole="button"
                accessibilityLabel="Link transaction"
                onPress={() => {
                  /* prototype — opens link search in live form */
                }}
                style={({ pressed }) => [
                  a.linkTxnBtn,
                  pressed && a.linkTxnBtnPressed,
                ]}
              >
                <Ionicons
                  name="link-outline"
                  size={18}
                  color={colors.primaryBright}
                />
                <Text style={a.linkTxnBtnLabel}>Link transaction</Text>
              </AppPressable>
            </View>
          ) : (
            <FieldBlock
              label="Link to another transaction"
              value={sample.linkedLabel ?? ''}
            />
          )}
          <AttachmentsBlock
            items={attachments}
            isReadOnly={isReadOnly}
            onRemove={(id) =>
              setAttachments((prev) => prev.filter((x) => x.id !== id))
            }
          />
        </FieldGroup>

        {smsBody ? (
          <FieldGroup>
            <SmsBlock
              body={smsBody}
              showRemove={!isReadOnly}
              onRemove={() => setSmsBody(null)}
            />
          </FieldGroup>
        ) : null}

        <FieldGroup>
          <ReconciledBlock
            value={reconciled}
            readOnly={isReadOnly}
            onChange={setReconciled}
          />
        </FieldGroup>
      </ProtoScroll>
    </PrototypeShell>
  );
}

const GRID = colors.fieldBorder;

/**
 * Shared body surface — one recipe for every non-hero group so
 * backgrounds, borders, padding, and gaps stay symmetrical.
 */
const BODY_SURFACE = {
  borderRadius: radii.card,
  backgroundColor: 'rgba(10, 31, 61, 0.55)',
  borderWidth: 1,
  borderColor: colors.stroke,
  padding: space[12],
  marginBottom: GROUP_GAP,
  gap: space[12],
} as const;

const a = StyleSheet.create({
  headerWashRoot: {
    flex: 1,
  },
  headerWashBase: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.background,
  },
  headerWashTint: {
    ...StyleSheet.absoluteFill,
  },
  metaLine: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginBottom: space[8],
  },
  group: {
    ...BODY_SURFACE,
  },
  hero: {
    marginTop: space[12],
    marginBottom: GROUP_GAP,
    borderRadius: radii.card,
    borderWidth: 1.5,
    overflow: 'hidden',
    backgroundColor: 'rgba(10, 31, 61, 0.72)',
  },
  heroWash: {
    ...StyleSheet.absoluteFill,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  cell: {
    position: 'relative',
    paddingHorizontal: space[10],
    paddingTop: space[6],
    paddingBottom: space[8],
  },
  /**
   * Invisible full-cell press layer — does not change layout or look.
   */
  heroHit: {
    ...StyleSheet.absoluteFill,
  },
  cellBorderRight: {
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: GRID,
  },
  cellBorderBottom: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: GRID,
  },
  dateCell: {
    flex: 1.45,
    minWidth: 0,
  },
  timeCell: {
    flex: 1,
    minWidth: 0,
  },
  labelCenterWrap: {
    alignItems: 'center',
  },
  iconValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minWidth: 0,
  },
  iconValueMiddle: {
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },
  rowChevron: {
    flexShrink: 0,
  },
  /** Same as live fieldStyles.fieldValueTypography — body fields only. */
  liveFieldValue: {
    fontFamily: fonts.medium,
    fontSize: fontSize.input,
    color: colors.textPrimary,
  },
  liveFieldValueMuted: {
    color: colors.textMuted,
  },
  /**
   * Compact single line (no FieldLabel — its flex:1 + margin broke title + height).
   * Title uses same type recipe as FieldLabel.
   */
  amountCell: {
    /** Position context for absolute hit layer only. */
    position: 'relative',
    /** Compact row +6px total vs first single-line (3px top + 3px bottom). */
    paddingTop: space[8] + 3,
    paddingBottom: space[8] + 3,
    minHeight: 0,
  },
  amountRowInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
  },
  amountLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.fieldLabel,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.textMuted,
    flexShrink: 0,
  },
  amountRequired: {
    fontFamily: fonts.bold,
    fontSize: fontSize.fieldLabel,
    color: colors.moneyNegative,
    flexShrink: 0,
    marginRight: space[6],
  },
  /** Left-aligned icon + value on one row. */
  whenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: space[6],
    minWidth: 0,
    minHeight: 28,
  },
  /**
   * Hero date / time / account values: body fields use input (16);
   * hero is +1px → 17.
   */
  heroValue: {
    fontSize: fontSize.input + 1,
    lineHeight: 22,
  },
  whenText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.input + 1,
    color: colors.textPrimary,
    lineHeight: 22,
    flexShrink: 1,
    minWidth: 0,
  },
  amountText: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.extrabold,
    fontSize: 25,
    lineHeight: 28,
    letterSpacing: -0.3,
    textAlign: 'right',
  },
  amountEmpty: {
    color: colors.textMuted,
  },
  /** Live pair chrome (category · subcategory). */
  pairChrome: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    backgroundColor: 'rgba(0, 8, 20, 0.45)',
    overflow: 'hidden',
  },
  pairRow: {
    paddingHorizontal: space[10],
    paddingVertical: space[10],
    minHeight: 48,
    justifyContent: 'center',
  },
  pairDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.strokeStrong,
    marginHorizontal: space[14],
  },
  /** Title row only — checkbox sits at the end of the label line. */
  reconcileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[12],
    minWidth: 0,
  },
  reconcileTitle: {
    flex: 1,
    minWidth: 0,
  },
  checkboxHit: {
    flexShrink: 0,
    paddingVertical: space[2],
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.surfaceHighlight,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  checkboxOn: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  attachEmpty: {
    fontFamily: fonts.regular,
    fontSize: fontSize.input,
    color: colors.textMuted,
  },
  attachRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[8],
  },
  attachChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[6],
    maxWidth: '100%',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    paddingHorizontal: space[10],
    paddingVertical: space[8],
    paddingRight: space[32],
    position: 'relative',
  },
  attachName: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
    flexShrink: 1,
  },
  attachRemove: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceHighlight,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachAdd: {
    borderStyle: 'dashed',
    borderColor: colors.textMuted,
    paddingRight: space[10],
  },
  attachAddText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  /** Soft purple fill inside the same shell shape as other fields. */
  smsWell: {
    borderColor: 'rgba(192, 132, 252, 0.35)',
    backgroundColor: colors.accentPurpleSoft,
    gap: space[8],
    alignItems: 'stretch',
  },
  smsBody: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    lineHeight: 20,
    color: colors.textSoft,
  },
  /** Add-mode link CTA — not a select field. */
  linkTxnBtn: {
    minHeight: 48,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[8],
    paddingHorizontal: space[12],
  },
  linkTxnBtnPressed: {
    opacity: 0.88,
  },
  linkTxnBtnLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.primaryBright,
  },
  removeSmsBtn: {
    alignSelf: 'flex-start',
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    paddingHorizontal: space[12],
    paddingVertical: space[6],
  },
  removeSmsBtnPressed: {
    opacity: 0.8,
  },
  removeSmsText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.accentPurple,
  },
});
