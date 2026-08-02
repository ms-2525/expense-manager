import { StyleSheet } from 'react-native';

import {
  colors,
  fonts,
  fontSize,
  layout,
  radii,
  space,
} from '@/ui/theme/tokens';

/** Shared layout chrome for transaction add / edit / detail screens. */
export const transactionFormLayoutStyles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: { flex: 1 },
  scroll: {
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[12],
    paddingBottom: space[24],
  },
  typeRow: {
    flexDirection: 'row',
    gap: space[8],
    marginBottom: space[16],
  },
  dateTimeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[10],
    marginBottom: space[16],
  },
  dateCol: {
    flex: 1.35,
    minWidth: 0,
  },
  timeCol: {
    flex: 1,
    minWidth: 0,
    maxWidth: 148,
  },
  typeChip: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeChipLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textMuted,
  },
  pairWrap: {
    marginBottom: space[16],
  },
  pairChrome: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    backgroundColor: 'rgba(0, 8, 20, 0.45)',
    overflow: 'hidden',
  },
  pairDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.strokeStrong,
    marginHorizontal: space[14],
  },
  halfRow: {
    flexDirection: 'row',
    gap: space[10],
    alignItems: 'flex-start',
    marginBottom: space[16],
  },
  half: {
    flex: 1,
    minWidth: 0,
  },
  remarks: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  cashbackBlock: {
    marginBottom: space[16],
    gap: space[8],
  },
  cashbackField: {
    marginBottom: 0,
  },
  reconcileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[12],
    marginBottom: space[16],
  },
  reconcileLabel: {
    flex: 1,
    minWidth: 0,
  },
  smsBox: {
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.35)',
    backgroundColor: colors.accentPurpleSoft,
    padding: space[12],
    gap: space[8],
    marginBottom: space[16],
  },
  smsBody: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    lineHeight: 20,
    color: colors.textSoft,
  },
  linkedList: {
    gap: space[10],
    marginBottom: space[16],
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
