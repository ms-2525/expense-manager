import { StyleSheet } from 'react-native';

import {
  colors,
  fonts,
  fontSize,
  layout,
  radii,
  space,
  textStyles,
} from '@/ui/theme/tokens';

/** Vertical rhythm between body groups (Option A). */
const GROUP_GAP = space[12];

/**
 * Shared body surface — one recipe for every non-hero group so
 * backgrounds, borders, padding, and gaps stay symmetrical.
 */
const BODY_SURFACE = {
  borderRadius: radii.card,
  backgroundColor: colors.surfaceVeil55,
  borderWidth: 1,
  borderColor: colors.stroke,
  /** Group edge → field shell (L/R/T/B). */
  padding: space[10],
  marginBottom: GROUP_GAP,
  gap: space[12],
} as const;

const GRID = colors.fieldBorder;

/** Shared layout chrome for transaction add / edit / detail screens (Option A). */
export const transactionFormLayoutStyles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: { flex: 1 },
  /** Clips KASV so it cannot paint/hit-test over the sticky FormFooter. */
  scrollHost: {
    flex: 1,
    minHeight: 0,
    overflow: 'hidden',
  },
  scroll: {
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[8],
    paddingBottom: space[24],
  },

  /** Stack header wash (navy base + type tint). */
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

  typeRow: {
    flexDirection: 'row',
    gap: space[8],
  },
  typeChip: {
    flex: 1,
    minHeight: 40,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    /** Match new/edit transaction page canvas (not elevated surface). */
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[6],
  },
  typeChipLabel: {
    fontFamily: fonts.semibold,
    /** Was fontSize.sm (12); +3px total → body (15). */
    fontSize: fontSize.body,
    color: colors.textMuted,
  },

  /** Outer group container — identical for every non-hero block. */
  group: {
    ...BODY_SURFACE,
  },
  /**
   * Remarks group only — Android clips overflow to the group bounds, and the
   * suggestion panel is absolutely positioned above the well. Do not put
   * overflow:visible on every field group. Call sites: wrap RemarksField.
   */
  remarksFieldGroup: {
    overflow: 'visible',
    zIndex: 3,
  },

  /** Hero spreadsheet (only special surface). */
  hero: {
    marginTop: space[12],
    marginBottom: GROUP_GAP,
    borderRadius: radii.card,
    borderWidth: 1.5,
    overflow: 'hidden',
    backgroundColor: colors.surfaceVeil72,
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
  /** Full-width date row when Time is hidden (recurring start date). */
  dateCellFull: {
    flex: 1,
    minWidth: 0,
  },
  timeCell: {
    flex: 1,
    minWidth: 0,
  },
  amountCell: {
    position: 'relative',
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
  amountText: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.extrabold,
    fontSize: fontSize['4xl'],
    lineHeight: fontSize['5xl'],
    letterSpacing: -0.3,
    textAlign: 'right',
  },
  amountEmpty: {
    color: colors.textMuted,
  },
  /**
   * Account row: name left, running balance right.
   * flex-start: emoji is taller than the name; center would drop the figure.
   */
  accountValueWithBalance: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[8],
    minWidth: 0,
  },
  accountValueMain: {
    flex: 1,
    minWidth: 0,
  },
  /** Running balance beside Account / From / To (detail). Base: textStyles.runningBalance. */
  accountRunningBalance: {
    ...textStyles.runningBalance,
    fontSize: fontSize.sm + 1,
    flexShrink: 0,
    maxWidth: '46%',
    includeFontPadding: false,
  },
  whenRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    gap: space[6],
    minWidth: 0,
    minHeight: 28,
  },
  whenText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.input + 1,
    color: colors.textPrimary,
    lineHeight: 22,
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
  },
  /** Hero date / time / account values: body is 16; hero +1 → 17. */
  heroValue: {
    fontSize: fontSize.input + 1,
    lineHeight: 22,
  },
  iconValueRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[8],
    minWidth: 0,
  },
  iconValueMiddle: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[8],
    flex: 1,
    minWidth: 0,
  },
  valueEmoji: {
    fontSize: fontSize.emoji,
    lineHeight: fontSize.emoji + 2,
  },
  /** One line when short; wraps (no ellipsis) when the name is long. */
  valueFlex: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    fontFamily: fonts.semibold,
    fontSize: fontSize.input,
    color: colors.textPrimary,
    lineHeight: 22,
  },
  valueMuted: {
    color: colors.textMuted,
    fontFamily: fonts.regular,
  },
  rowChevron: {
    flexShrink: 0,
    marginTop: 2,
  },
  /** Title + optional gear above the full-cell press layer. */
  heroTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 2,
    minWidth: 0,
  },
  heroTitleLabel: {
    flex: 1,
    minWidth: 0,
  },
  heroGearHit: {
    flexShrink: 0,
    padding: space[2],
    /** Match FieldLabel title→control margin so gear sits on the title line. */
    marginBottom: space[3],
  },

  /** Live pair chrome (category · subcategory / From · To). */
  pairChrome: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.sheetScrim,
    overflow: 'hidden',
  },
  pairDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.strokeStrong,
    marginHorizontal: space[14],
  },

  /**
   * Body field block (label + shell).
   * No gap here — FieldLabel.marginBottom is the only title→control spacing.
   */
  fieldBlock: {},
  fieldWell: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.sheetScrim,
    paddingHorizontal: layout.fieldInputPaddingHorizontal,
    paddingVertical: space[12],
    minHeight: 48,
    justifyContent: 'center',
  },
  liveFieldValue: {
    fontFamily: fonts.medium,
    fontSize: fontSize.input,
    color: colors.textPrimary,
  },

  /** Title row only — checkbox (or net amount) at end of the label line. */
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
  /** Detail-only net of this txn + linked partners (same row chrome as Reconciled). */
  netAmount: {
    flexShrink: 0,
    fontFamily: fonts.semibold,
    fontSize: fontSize.input,
    textAlign: 'right',
    maxWidth: '55%',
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
    borderColor: colors.primaryInk,
    backgroundColor: colors.primarySoft,
  },

  /** Soft purple fill inside the same shell shape as other fields. */
  smsWell: {
    borderColor: colors.purpleA35,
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

  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[8],
    alignItems: 'center',
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.primaryInk,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: space[12],
    paddingVertical: space[6],
    maxWidth: '100%',
  },
  tagText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  tagAddChip: {
    borderStyle: 'dashed',
    borderColor: colors.textMuted,
    backgroundColor: 'transparent',
  },
  tagAddText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },

  /** Zero-size hosts for Date/Time/Select sheets opened from hero cells. */
  hiddenHost: {
    position: 'absolute',
    width: 0,
    height: 0,
    overflow: 'hidden',
    opacity: 0,
  },

  linkedList: {
    gap: space[10],
  },
  linkedCard: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  linkedPressed: {
    opacity: 0.88,
  },
  linkedRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[10],
    paddingVertical: space[10],
    paddingRight: space[10],
    paddingLeft: space[10],
  },
  linkedStory: {
    flex: 1,
    minWidth: 0,
    borderLeftWidth: 3,
    paddingLeft: space[10],
    gap: space[4],
  },
  linkedKind: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize['2xs'],
    textTransform: 'uppercase',
    letterSpacing: 0.45,
  },
  linkedMeta: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  linkedTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    minWidth: 0,
  },
  linkedGlyph: {
    fontSize: fontSize.lg,
    lineHeight: fontSize.lg + 2,
  },
  linkedTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    flexShrink: 1,
  },
  linkedNotes: {
    marginTop: space[2],
  },
  linkedAmountCol: {
    alignItems: 'flex-end',
    flexShrink: 0,
    minWidth: 72,
    maxWidth: '42%',
    paddingTop: space[2],
  },
  linkedAmount: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
    textAlign: 'right',
  },
});
