/**
 * Shared chrome for transaction-screen prototypes only.
 * Do not import this from production UI.
 */

import { type ReactNode, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Ionicons } from '@expo/vector-icons';
import { AppPressable } from '@/ui/components/AppPressable';
import { FieldLabel } from '@/ui/components/FieldLabel';
import {
  fieldValueMutedTypography,
  fieldValueTypography,
} from '@/ui/components/fieldStyles';
import {
  FormFooter,
  formFooterScrollClearance,
} from '@/ui/components/formFooterStyles';
import { Screen } from '@/ui/components/Screen';
import {
  colors,
  fonts,
  fontSize,
  layout,
  moneyFlow,
  radii,
  space,
} from '@/ui/theme/tokens';

import {
  PrototypeFooter,
  prototypeFooterScrollClearance,
  type PrototypeFooterVariant,
} from './prototypeFooters';
import {
  sampleForMode,
  type PrototypeMode,
  type PrototypeTxnSample,
} from './sampleData';

export type { PrototypeFooterVariant };

export type PrototypeScreenProps = {
  title: string;
};

const MODES: { key: PrototypeMode; label: string }[] = [
  { key: 'detail', label: 'Detail' },
  { key: 'edit', label: 'Edit' },
  { key: 'add', label: 'Add' },
];

export function usePrototypeMode(): {
  mode: PrototypeMode;
  sample: PrototypeTxnSample;
  isReadOnly: boolean;
  showFooter: boolean;
  ModeBar: () => ReactNode;
} {
  const [mode, setMode] = useState<PrototypeMode>('detail');
  const sample = sampleForMode(mode);
  const isReadOnly = mode === 'detail';
  const showFooter = mode === 'edit' || mode === 'add';

  function ModeBar() {
    return (
      <View style={shared.modeBar}>
        <Text style={shared.modeEyebrow}>Prototype mode</Text>
        <View style={shared.modeRow}>
          {MODES.map((m) => {
            const on = mode === m.key;
            return (
              <AppPressable
                key={m.key}
                onPress={() => setMode(m.key)}
                style={[shared.modeChip, on && shared.modeChipOn]}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
              >
                <Text style={[shared.modeChipText, on && shared.modeChipTextOn]}>
                  {m.label}
                </Text>
              </AppPressable>
            );
          })}
        </View>
      </View>
    );
  }

  return { mode, sample, isReadOnly, showFooter, ModeBar };
}

/**
 * Match live transaction screens:
 * - Screen horizontal pad = 0 (screenFlush) so type wash is edge-to-edge
 * - Content owns the single 12px inset via ProtoScroll
 *
 * Footer: omit `footerVariant` → production FormFooter (Option A baseline).
 * Pass `footerVariant` for B–E experiments only.
 */
export function PrototypeShell({
  children,
  tint,
  showFooter,
  showDelete = true,
  saveLabel = 'Save',
  footerVariant,
}: {
  children: ReactNode;
  tint?: string;
  showFooter: boolean;
  /** Edit shows Delete; Add does not. */
  showDelete?: boolean;
  saveLabel?: string;
  /** Prototype-only footer experiment. Leave unset for production FormFooter. */
  footerVariant?: PrototypeFooterVariant;
}) {
  return (
    <Screen
      edges={['left', 'right']}
      contentStyle={shared.screenFlush}
    >
      {/* Full-bleed type tint (expense red / income green / …) */}
      <View style={[shared.flex, tint ? { backgroundColor: tint } : null]}>
        <View style={shared.flex}>{children}</View>
        {showFooter ? (
          footerVariant ? (
            <PrototypeFooter
              variant={footerVariant}
              solid
              showDelete={showDelete}
              saveLabel={saveLabel}
            />
          ) : (
            <FormFooter
              solid
              onCancel={() => {}}
              onDelete={showDelete ? () => {} : undefined}
              onSave={() => {}}
              saveLabel={saveLabel}
            />
          )
        ) : null}
      </View>
    </Screen>
  );
}

export function prototypeScrollPad(
  showFooter: boolean,
  insetsBottom: number,
  footerVariant?: PrototypeFooterVariant,
) {
  if (!showFooter) return space[32] + insetsBottom;
  if (footerVariant) {
    return prototypeFooterScrollClearance(footerVariant, insetsBottom);
  }
  return formFooterScrollClearance(insetsBottom);
}

/** Full-width wrapping value — never ellipsize for prototype stress tests. */
export function WrapValue({
  children,
  style,
  muted,
  large,
}: {
  children: string;
  style?: StyleProp<TextStyle>;
  muted?: boolean;
  large?: boolean;
}) {
  const text = children.trim() || '—';
  const empty = !children.trim();
  return (
    <Text
      style={[
        shared.wrapValue,
        large && shared.wrapValueLarge,
        muted || empty ? shared.wrapValueMuted : null,
        style,
      ]}
    >
      {text}
    </Text>
  );
}

export function SectionCard({
  title,
  children,
  style,
}: {
  title?: string;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[shared.sectionCard, style]}>
      {title ? <Text style={shared.sectionTitle}>{title}</Text> : null}
      {children}
    </View>
  );
}

export function TypePills({
  type,
  readOnly,
}: {
  type: PrototypeTxnSample['type'];
  readOnly: boolean;
}) {
  const kinds: PrototypeTxnSample['type'][] = ['expense', 'income', 'transfer'];
  return (
    <View style={shared.typeRow}>
      {kinds.map((k) => {
        const flow = moneyFlow[k];
        const on = type === k;
        return (
          <View
            key={k}
            style={[
              shared.typePill,
              on && {
                borderColor: flow.border,
                backgroundColor: flow.soft,
              },
              readOnly && !on && { opacity: 0.45 },
            ]}
          >
            <Text
              style={[
                shared.typePillText,
                on && { color: flow.solid },
              ]}
            >
              {k === 'expense' ? 'Expense' : k === 'income' ? 'Income' : 'Transfer'}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function flowFor(sample: PrototypeTxnSample) {
  return moneyFlow[sample.type];
}

export function AmountHero({
  sample,
  compact,
}: {
  sample: PrototypeTxnSample;
  compact?: boolean;
}) {
  const flow = flowFor(sample);
  const amount = sample.amountLabel.trim()
    ? `${sample.currencySymbol}${sample.amountLabel}`
    : `${sample.currencySymbol}0`;
  return (
    <View style={[shared.hero, compact && shared.heroCompact]}>
      <Text style={shared.heroEyebrow}>
        {sample.displayId}
        {sample.reconciled ? ' · Reconciled' : ''}
      </Text>
      <Text
        style={[
          shared.heroAmount,
          compact && shared.heroAmountCompact,
          { color: flow.solid },
        ]}
      >
        {amount}
      </Text>
      {sample.cashbackLabel ? (
        <Text style={shared.heroCashback}>
          Cashback {sample.cashbackLabel}
          {sample.cashbackAmountLabel
            ? ` · ${sample.cashbackAmountLabel}`
            : ''}
        </Text>
      ) : null}
    </View>
  );
}

export function FieldBlock({
  label,
  value,
  emoji,
  hint,
  hintColor,
  hintBullet,
  required,
  valueColor,
  /** Select-style chevron (edit/add). Hidden on detail / read-only. */
  dropdown = false,
}: {
  label: string;
  value: string;
  /** Leading master/account emoji when present. */
  emoji?: string | null;
  hint?: string;
  hintColor?: string;
  /** Middle-dot before hint brackets (live Cashback Amt title). */
  hintBullet?: boolean;
  required?: boolean;
  /** Override value text color (e.g. signed cashback amount). */
  valueColor?: string;
  dropdown?: boolean;
}) {
  const glyph = emoji?.trim() ? emoji.trim() : null;
  const empty = !value.trim();
  return (
    <View style={shared.fieldBlock}>
      <FieldLabel
        label={label}
        required={required}
        hint={hint}
        hintColor={hintColor}
        hintBullet={hintBullet}
      />
      <View style={shared.fieldWell}>
        <View style={shared.fieldWellRow}>
          {glyph || !empty ? (
            <View style={shared.valueWithEmoji}>
              {glyph ? <Text style={shared.valueEmoji}>{glyph}</Text> : null}
              <Text
                style={[
                  shared.valueFlex,
                  fieldValueTypography,
                  valueColor ? { color: valueColor } : null,
                ]}
              >
                {empty ? '—' : value}
              </Text>
            </View>
          ) : (
            <Text style={[shared.valueFlex, fieldValueMutedTypography]}>—</Text>
          )}
          {dropdown ? (
            <Ionicons
              name="chevron-down"
              size={18}
              color={colors.textMuted}
              style={shared.dropdownChevron}
            />
          ) : null}
        </View>
      </View>
    </View>
  );
}

export function TagWrap({
  tags,
  showAdd = false,
}: {
  tags: string[];
  /** Edit/add: dashed Add chip like attachments. */
  showAdd?: boolean;
}) {
  if (tags.length === 0 && !showAdd) {
    return <WrapValue muted>—</WrapValue>;
  }
  return (
    <View style={shared.tagRow}>
      {tags.map((t) => (
        <View key={t} style={shared.tagChip}>
          <Text style={shared.tagText}>{t}</Text>
        </View>
      ))}
      {showAdd ? (
        <View style={[shared.tagChip, shared.tagAddChip]}>
          <Ionicons name="add-outline" size={16} color={colors.textMuted} />
          <Text style={shared.tagAddText}>Add</Text>
        </View>
      ) : null}
    </View>
  );
}

export function ProtoScroll({
  showFooter,
  footerVariant,
  children,
  contentStyle,
}: {
  showFooter: boolean;
  /** Keep in sync with PrototypeShell `footerVariant` for scroll clearance. */
  footerVariant?: PrototypeFooterVariant;
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={shared.flex}
      contentContainerStyle={[
        shared.scroll,
        {
          paddingBottom: prototypeScrollPad(
            showFooter,
            insets.bottom,
            footerVariant,
          ),
        },
        contentStyle,
      ]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="always"
    >
      {children}
    </ScrollView>
  );
}

export const shared = StyleSheet.create({
  flex: { flex: 1 },
  /** Same as transactionScreenStyles.screenFlush — Screen must not double-pad. */
  screenFlush: {
    paddingHorizontal: 0,
  },
  /**
   * Single L/R inset for field chrome (= global 12px).
   * Type wash lives outside this (full width under PrototypeShell).
   */
  scroll: {
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[8],
  },
  modeBar: {
    marginBottom: space[12],
    gap: space[6],
  },
  modeEyebrow: {
    fontFamily: fonts.semibold,
    fontSize: fontSize['2xs'],
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  modeRow: {
    flexDirection: 'row',
    gap: space[8],
  },
  modeChip: {
    flex: 1,
    minHeight: 36,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeChipOn: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  modeChipText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  modeChipTextOn: {
    color: colors.primaryBright,
  },
  sectionCard: {
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: 'rgba(10, 31, 61, 0.72)',
    padding: space[14],
    marginBottom: space[12],
    gap: space[12],
  },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: colors.textMuted,
    marginBottom: space[2],
  },
  typeRow: {
    flexDirection: 'row',
    gap: space[8],
  },
  typePill: {
    flex: 1,
    minHeight: 40,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[6],
  },
  typePillText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  hero: {
    alignItems: 'center',
    paddingVertical: space[16],
    paddingHorizontal: space[12],
    marginBottom: space[12],
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: 'rgba(0, 8, 20, 0.4)',
    gap: space[4],
  },
  heroCompact: {
    paddingVertical: space[10],
    marginBottom: space[8],
  },
  heroEyebrow: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  heroAmount: {
    fontFamily: fonts.extrabold,
    fontSize: 36,
    lineHeight: 42,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  heroAmountCompact: {
    fontSize: 28,
    lineHeight: 34,
  },
  heroCashback: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyPositive,
    textAlign: 'center',
  },
  fieldBlock: {
    gap: space[3],
  },
  fieldLabelRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
  },
  fieldLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.fieldLabel,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  req: {
    fontFamily: fonts.bold,
    fontSize: fontSize.fieldLabel,
    color: colors.moneyNegative,
    marginLeft: 2,
  },
  fieldHint: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  fieldWell: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    backgroundColor: 'rgba(0, 8, 20, 0.45)',
    paddingHorizontal: layout.fieldInputPaddingHorizontal,
    paddingVertical: space[12],
    minHeight: 48,
    justifyContent: 'center',
  },
  fieldWellRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minWidth: 0,
  },
  dropdownChevron: {
    flexShrink: 0,
    marginLeft: space[4],
  },
  valueWithEmoji: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minWidth: 0,
  },
  valueEmoji: {
    fontSize: fontSize.emoji,
    lineHeight: fontSize.emoji + 2,
  },
  valueFlex: {
    flex: 1,
    minWidth: 0,
  },
  wrapValue: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.input,
    color: colors.textPrimary,
    lineHeight: 22,
  },
  wrapValueLarge: {
    fontSize: fontSize['2xl'],
    lineHeight: 28,
  },
  wrapValueMuted: {
    color: colors.textMuted,
    fontFamily: fonts.regular,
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
    borderColor: colors.primary,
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
  banner: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.35)',
    backgroundColor: colors.accentPurpleSoft,
    padding: space[12],
    marginBottom: space[12],
  },
  bannerText: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    lineHeight: 20,
    color: colors.textSoft,
  },
  note: {
    fontFamily: fonts.regular,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
    marginBottom: space[10],
    lineHeight: 16,
  },
});
