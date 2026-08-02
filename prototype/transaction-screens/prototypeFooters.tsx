/**
 * Throwaway footer experiments for transaction-screen prototypes B–E.
 *
 * Layout rule (learned from production FormFooter): NEVER put `flex: 1` on
 * AppPressable / Pressable — Yoga collapses it so buttons hug the left.
 * Equal width lives on a plain `View` slot; Pressable fills width/height 100%.
 *
 * Patterns (from iOS HIG, Material, NN/g, banking apps):
 *  B dual     — 50/50 Cancel | Save; Delete as quiet text under (edit only)
 *  C stack    — full-width primary Save; secondary row Cancel · Delete
 *  D trailing — iOS-style: Cancel left text, Save right filled capsule; Delete icon left
 *  E thirds   — equal 3-column dock with View slots (production-safe layout)
 *
 * Production FormFooter is unchanged — pick a winner, then port once.
 */

import { Ionicons } from '@expo/vector-icons';
import { type ComponentProps } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppPressable } from '@/ui/components/AppPressable';
import { formFooterBottomLift } from '@/ui/components/formFooterStyles';
import { colors, fonts, fontSize, layout, radii, space } from '@/ui/theme/tokens';

export type PrototypeFooterVariant =
  | 'dual'
  | 'stack'
  | 'trailing'
  | 'thirds';

type IonName = ComponentProps<typeof Ionicons>['name'];

type PrototypeFooterProps = {
  variant: PrototypeFooterVariant;
  showDelete: boolean;
  saveLabel?: string;
  solid?: boolean;
};

const BTN_H = 52;
const DOCK_H = 56;
const TEXT_ROW_H = 40;
const CAPTION_H = 14;

export const FOOTER_VARIANT_CAPTION: Record<PrototypeFooterVariant, string> = {
  dual: 'B · Dual actions (50/50 Cancel|Save · Delete text under)',
  stack: 'C · Stacked (full-width Save · secondary row under)',
  trailing: 'D · Trailing Save (iOS Cancel left · Save right)',
  thirds: 'E · Equal thirds dock (layout-safe slots)',
};

export function prototypeFooterScrollClearance(
  variant: PrototypeFooterVariant | undefined,
  insetsBottom: number,
): number {
  const lift = formFooterBottomLift(insetsBottom);
  const vPad = space[10] * 2;
  const caption = CAPTION_H + space[6];
  if (!variant) {
    return DOCK_H + vPad + lift + space[24];
  }
  switch (variant) {
    case 'dual':
      // Save row + optional delete text row
      return BTN_H + TEXT_ROW_H + caption + vPad + lift + space[24];
    case 'stack':
      return BTN_H + space[8] + TEXT_ROW_H + caption + vPad + lift + space[24];
    case 'trailing':
      return BTN_H + caption + vPad + lift + space[24];
    case 'thirds':
      return DOCK_H + caption + vPad + lift + space[24];
  }
}

export function PrototypeFooter({
  variant,
  showDelete,
  saveLabel = 'Save',
  solid = true,
}: PrototypeFooterProps) {
  const insets = useSafeAreaInsets();
  const bottomLift = formFooterBottomLift(insets.bottom);

  return (
    <View
      style={[
        styles.shelf,
        solid && styles.shelfSolid,
        {
          paddingTop: space[10],
          paddingBottom: space[10] + bottomLift,
        },
      ]}
    >
      <Text style={styles.caption} numberOfLines={2}>
        {FOOTER_VARIANT_CAPTION[variant]}
      </Text>
      {variant === 'dual' ? (
        <DualBar showDelete={showDelete} saveLabel={saveLabel} />
      ) : null}
      {variant === 'stack' ? (
        <StackBar showDelete={showDelete} saveLabel={saveLabel} />
      ) : null}
      {variant === 'trailing' ? (
        <TrailingBar showDelete={showDelete} saveLabel={saveLabel} />
      ) : null}
      {variant === 'thirds' ? (
        <ThirdsDock showDelete={showDelete} saveLabel={saveLabel} />
      ) : null}
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════════
 * B · Dual actions
 * Most common mobile form pattern: two equal primary/secondary
 * buttons. Destructive is de-emphasized (text link under) so it
 * is never next to Save (Luke Wroblewski / destructive friction).
 * ═══════════════════════════════════════════════════════════════════ */

function DualBar({
  showDelete,
  saveLabel,
}: {
  showDelete: boolean;
  saveLabel: string;
}) {
  return (
    <View style={styles.col} accessibilityRole="toolbar">
      <View style={styles.row}>
        <View style={styles.slot} collapsable={false}>
          <FillButton
            label="Cancel"
            tone="neutral"
            onPress={() => {}}
          />
        </View>
        <View style={styles.gap8} />
        <View style={styles.slot} collapsable={false}>
          <FillButton
            label={saveLabel}
            tone="primary"
            icon="checkmark"
            onPress={() => {}}
          />
        </View>
      </View>
      {showDelete ? (
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel="Delete"
          onPress={() => {}}
          style={({ pressed }) => [
            styles.deleteTextRow,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons
            name="trash-outline"
            size={15}
            color={colors.btnDangerLabel}
          />
          <Text style={styles.deleteText}>Delete transaction</Text>
        </AppPressable>
      ) : (
        <View style={styles.deleteTextRowSpacer} />
      )}
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════════
 * C · Stacked primary
 * Material / banking: one full-width primary in the thumb zone.
 * Secondary actions sit in a quieter row above or below.
 * ═══════════════════════════════════════════════════════════════════ */

function StackBar({
  showDelete,
  saveLabel,
}: {
  showDelete: boolean;
  saveLabel: string;
}) {
  return (
    <View style={styles.col} accessibilityRole="toolbar">
      <View style={styles.fullWidthSlot} collapsable={false}>
        <FillButton
          label={saveLabel}
          tone="primarySolid"
          icon="checkmark"
          onPress={() => {}}
        />
      </View>
      <View style={styles.row}>
        <View style={styles.slot} collapsable={false}>
          <FillButton
            label="Cancel"
            tone="ghost"
            onPress={() => {}}
            height={TEXT_ROW_H}
          />
        </View>
        {showDelete ? (
          <>
            <View style={styles.gap8} />
            <View style={styles.slot} collapsable={false}>
              <FillButton
                label="Delete"
                tone="dangerGhost"
                icon="trash-outline"
                onPress={() => {}}
                height={TEXT_ROW_H}
              />
            </View>
          </>
        ) : null}
      </View>
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════════
 * D · Trailing primary (iOS toolbar)
 * Cancel (and Delete) on the leading edge; Save as a filled capsule
 * on the trailing edge. Matches Apple HIG: primary on trailing side.
 * ═══════════════════════════════════════════════════════════════════ */

function TrailingBar({
  showDelete,
  saveLabel,
}: {
  showDelete: boolean;
  saveLabel: string;
}) {
  return (
    <View style={styles.trailingRow} accessibilityRole="toolbar">
      <View style={styles.trailingLead}>
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel="Cancel"
          onPress={() => {}}
          style={({ pressed }) => [
            styles.trailingTextHit,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.trailingCancel}>Cancel</Text>
        </AppPressable>
        {showDelete ? (
          <AppPressable
            accessibilityRole="button"
            accessibilityLabel="Delete"
            onPress={() => {}}
            style={({ pressed }) => [
              styles.trailingDeleteHit,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              name="trash-outline"
              size={20}
              color={colors.btnDangerLabel}
            />
          </AppPressable>
        ) : null}
      </View>
      <View style={styles.trailingSaveWrap} collapsable={false}>
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel={saveLabel}
          onPress={() => {}}
          style={({ pressed }) => [
            styles.trailingSave,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="checkmark" size={18} color="#06140c" />
          <Text style={styles.trailingSaveLabel} numberOfLines={1}>
            {saveLabel}
          </Text>
        </AppPressable>
      </View>
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════════
 * E · Equal thirds dock
 * Same slot layout as production FormFooter (proven full-width).
 * Visual hierarchy: Cancel muted · Delete danger soft · Save solid.
 * ═══════════════════════════════════════════════════════════════════ */

function ThirdsDock({
  showDelete,
  saveLabel,
}: {
  showDelete: boolean;
  saveLabel: string;
}) {
  type Seg = {
    key: string;
    label: string;
    icon: IonName;
    tone: FillTone;
  };
  const segs: Seg[] = [
    { key: 'cancel', label: 'Cancel', icon: 'close', tone: 'neutral' },
  ];
  if (showDelete) {
    segs.push({
      key: 'delete',
      label: 'Delete',
      icon: 'trash-outline',
      tone: 'danger',
    });
  }
  segs.push({
    key: 'save',
    label: saveLabel,
    icon: 'checkmark',
    tone: 'primarySolid',
  });

  return (
    <View style={styles.thirdsDock} accessibilityRole="toolbar">
      {segs.map((seg, i) => (
        <View key={seg.key} style={styles.thirdsSlot} collapsable={false}>
          {i > 0 ? (
            <View style={styles.thirdsDivider} pointerEvents="none" />
          ) : null}
          <AppPressable
            accessibilityRole="button"
            accessibilityLabel={seg.label}
            onPress={() => {}}
            style={({ pressed }) => [
              styles.thirdsPress,
              toneWell(seg.tone),
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              name={seg.icon}
              size={20}
              color={toneLabel(seg.tone)}
            />
            <Text
              style={[styles.thirdsLabel, { color: toneLabel(seg.tone) }]}
              numberOfLines={1}
            >
              {seg.label}
            </Text>
          </AppPressable>
        </View>
      ))}
    </View>
  );
}

/* ─── shared filled button (always inside a flex slot) ───────────── */

type FillTone =
  | 'primary'
  | 'primarySolid'
  | 'neutral'
  | 'ghost'
  | 'danger'
  | 'dangerGhost';

function FillButton({
  label,
  tone,
  icon,
  onPress,
  height = BTN_H,
}: {
  label: string;
  tone: FillTone;
  icon?: IonName;
  onPress: () => void;
  height?: number;
}) {
  const labelColor = toneLabel(tone);
  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.fillBtn,
        { height },
        toneWell(tone),
        pressed && styles.pressed,
      ]}
    >
      {icon ? <Ionicons name={icon} size={18} color={labelColor} /> : null}
      <Text style={[styles.fillLabel, { color: labelColor }]} numberOfLines={1}>
        {label}
      </Text>
    </AppPressable>
  );
}

function toneLabel(tone: FillTone): string {
  switch (tone) {
    case 'primary':
    case 'primarySolid':
      return tone === 'primarySolid' ? '#06140c' : colors.btnSuccessLabel;
    case 'danger':
    case 'dangerGhost':
      return colors.btnDangerLabel;
    case 'ghost':
      return colors.textSoft;
    case 'neutral':
    default:
      return colors.textPrimary;
  }
}

function toneWell(tone: FillTone): {
  backgroundColor: string;
  borderColor: string;
  borderWidth: number;
} {
  switch (tone) {
    case 'primary':
      return {
        backgroundColor: colors.btnSuccessBg,
        borderColor: colors.btnSuccessBorder,
        borderWidth: 1,
      };
    case 'primarySolid':
      return {
        backgroundColor: colors.moneyPositive,
        borderColor: colors.moneyPositive,
        borderWidth: 0,
      };
    case 'danger':
      return {
        backgroundColor: colors.btnDangerBg,
        borderColor: colors.btnDangerBorder,
        borderWidth: 1,
      };
    case 'dangerGhost':
      return {
        backgroundColor: 'transparent',
        borderColor: colors.btnDangerBorder,
        borderWidth: 1,
      };
    case 'ghost':
      return {
        backgroundColor: 'transparent',
        borderColor: colors.strokeStrong,
        borderWidth: 1,
      };
    case 'neutral':
    default:
      return {
        backgroundColor: colors.surfaceHighlight,
        borderColor: colors.strokeStrong,
        borderWidth: 1,
      };
  }
}

const styles = StyleSheet.create({
  shelf: {
    width: '100%',
    alignSelf: 'stretch',
    backgroundColor: 'transparent',
    paddingHorizontal: layout.screenHorizontalPadding,
    flexShrink: 0,
    gap: space[6],
  },
  shelfSolid: {
    backgroundColor: colors.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.strokeStrong,
  },
  caption: {
    fontFamily: fonts.medium,
    fontSize: 10,
    letterSpacing: 0.15,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 14,
  },
  pressed: {
    opacity: 0.85,
  },

  col: {
    width: '100%',
    gap: space[8],
  },
  row: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  /** Flex lives here — never on Pressable. */
  slot: {
    flex: 1,
    minWidth: 0,
  },
  fullWidthSlot: {
    width: '100%',
  },
  gap8: {
    width: space[8],
  },

  fillBtn: {
    width: '100%',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[6],
    paddingHorizontal: space[12],
  },
  fillLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.md,
    letterSpacing: 0.2,
    includeFontPadding: false,
  },

  deleteTextRow: {
    minHeight: TEXT_ROW_H,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[6],
    paddingVertical: space[6],
  },
  deleteTextRowSpacer: {
    height: space[4],
  },
  deleteText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.btnDangerLabel,
  },

  /* trailing (iOS) */
  trailingRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: BTN_H,
    gap: space[12],
  },
  trailingLead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    flexShrink: 1,
    minWidth: 0,
  },
  trailingTextHit: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: space[8],
    paddingVertical: space[8],
  },
  trailingCancel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md + 1,
    color: colors.primaryBright,
  },
  trailingDeleteHit: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.btnDangerBg,
    borderWidth: 1,
    borderColor: colors.btnDangerBorder,
  },
  trailingSaveWrap: {
    flexShrink: 0,
  },
  trailingSave: {
    minWidth: 120,
    height: BTN_H,
    paddingHorizontal: space[20],
    borderRadius: radii.pill,
    backgroundColor: colors.moneyPositive,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[6],
    ...Platform.select({
      ios: {
        shadowColor: colors.moneyPositive,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 10,
      },
      android: { elevation: 4 },
      default: {},
    }),
  },
  trailingSaveLabel: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize.md,
    color: '#06140c',
    letterSpacing: 0.2,
    includeFontPadding: false,
  },

  /* thirds dock */
  thirdsDock: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'stretch',
    height: DOCK_H,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.28,
        shadowRadius: 12,
      },
      android: { elevation: 4 },
      default: {},
    }),
  },
  thirdsSlot: {
    flex: 1,
    minWidth: 0,
    height: DOCK_H,
    position: 'relative',
  },
  thirdsDivider: {
    position: 'absolute',
    left: 0,
    top: 12,
    bottom: 12,
    width: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    zIndex: 1,
  },
  thirdsPress: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  thirdsLabel: {
    marginTop: 2,
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    letterSpacing: 0.15,
    includeFontPadding: false,
    textAlign: 'center',
  },
});
