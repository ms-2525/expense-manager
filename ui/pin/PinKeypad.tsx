/**
 * Shared 4-digit PIN keypad for Settings + lock screen (ticket 12A).
 *
 * Layout mirrors AmountCalculator: flex lives on a View cell, chrome lives on
 * an inner face View — never on Pressable (Android drops flex/border there).
 */

import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { AppPressable } from '@/ui/components/AppPressable';
import { APP_PIN_LENGTH } from '@/domain/pin';
import { SwapFadeView } from '@/ui/motion';
import { motionDuration, motionEasing } from '@/ui/motion/tokens';
import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
  textStyles,
} from '@/ui/theme/tokens';

type PinKey = '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '0' | 'clear' | 'del';

const ROWS: readonly (readonly PinKey[])[] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['clear', '0', 'del'],
];

const KEY_H = 64;

type PinKeypadProps = {
  label: string;
  value: string;
  hint?: string | null;
  hintTone?: 'muted' | 'danger';
  /** Show entered digits instead of filled dots (confirm steps). */
  revealDigits?: boolean;
  /** Lock screen only — bottom "Forgot PIN?" link (not a keypad key). */
  showForgot?: boolean;
  onDigit: (digit: string) => void;
  onDelete: () => void;
  /** Clear all entered digits (C key). */
  onClear: () => void;
  onForgot?: () => void;
};

export function PinKeypad({
  label,
  value,
  hint,
  hintTone = 'muted',
  revealDigits = false,
  showForgot = false,
  onDigit,
  onDelete,
  onClear,
  onForgot,
}: PinKeypadProps) {
  return (
    <View style={styles.root}>
      <View style={styles.top}>
        <Text style={styles.label}>{label}</Text>
        <View
          style={styles.dots}
          accessibilityLabel={
            revealDigits
              ? value.length > 0
                ? `PIN ${value.padEnd(APP_PIN_LENGTH, '·')}`
                : `Enter ${APP_PIN_LENGTH} digits`
              : `${value.length} of ${APP_PIN_LENGTH} digits`
          }
        >
          {Array.from({ length: APP_PIN_LENGTH }, (_, i) => {
            const digit = value[i];
            if (revealDigits) {
              return (
                <View key={`slot-${i}`} style={styles.digitSlot}>
                  <Text style={styles.digitSlotText}>{digit ?? ' '}</Text>
                </View>
              );
            }
            return <PinDot key={`dot-${i}`} filled={digit != null} />;
          })}
        </View>
        <SwapFadeView swapKey={hint ?? ''}>
          <Text
            style={[styles.hint, hintTone === 'danger' ? styles.hintDanger : null]}
          >
            {hint ?? ' '}
          </Text>
        </SwapFadeView>
      </View>

      <View style={styles.middle}>
        <View style={styles.pad}>
          {ROWS.map((row, rowIndex) => (
            <View
              key={`row-${rowIndex}`}
              style={[
                styles.row,
                rowIndex < ROWS.length - 1 ? styles.rowGap : null,
              ]}
            >
              {row.map((k) => (
                <KeyButton
                  key={k}
                  pinKey={k}
                  onDigit={onDigit}
                  onDelete={onDelete}
                  onClear={onClear}
                />
              ))}
            </View>
          ))}
        </View>

        {showForgot ? (
          <AppPressable
            accessibilityRole="button"
            onPress={onForgot}
            style={styles.forgotLink}
          >
            <Text style={styles.forgotLinkText}>Forgot PIN?</Text>
          </AppPressable>
        ) : (
          <View style={styles.forgotSpacer} />
        )}
      </View>
    </View>
  );
}

function PinDot({ filled }: { filled: boolean }) {
  const reducedMotion = useReducedMotion();
  const fill = useSharedValue(filled ? 1 : 0);

  useEffect(() => {
    const target = filled ? 1 : 0;
    if (reducedMotion) {
      fill.value = target;
      return;
    }
    fill.value = withTiming(target, {
      duration: motionDuration.fade,
      easing: motionEasing.standard,
    });
  }, [filled, reducedMotion, fill]);

  const animatedStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      fill.value,
      [0, 1],
      ['rgba(0, 0, 0, 0)', colors.primaryInk],
    ),
    borderColor: interpolateColor(
      fill.value,
      [0, 1],
      [colors.fieldBorder, colors.primaryInk],
    ),
    transform: [{ scale: 0.85 + 0.15 * fill.value }],
  }));

  return <Animated.View style={[styles.dot, animatedStyle]} />;
}

function KeyButton({
  pinKey,
  onDigit,
  onDelete,
  onClear,
}: {
  pinKey: PinKey;
  onDigit: (digit: string) => void;
  onDelete: () => void;
  onClear: () => void;
}) {
  const isDigit = pinKey !== 'clear' && pinKey !== 'del';
  const label =
    pinKey === 'clear' ? 'C' : pinKey === 'del' ? '⌫' : pinKey;
  const a11y =
    pinKey === 'clear'
      ? 'Clear PIN'
      : pinKey === 'del'
        ? 'Delete'
        : pinKey;

  return (
    <View style={styles.cell}>
      <AppPressable
        accessibilityRole="button"
        accessibilityLabel={a11y}
        onPress={() => {
          if (pinKey === 'clear') onClear();
          else if (pinKey === 'del') onDelete();
          else onDigit(pinKey);
        }}
        style={({ pressed }) => [styles.hit, pressed ? styles.hitPressed : null]}
      >
        <View
          collapsable={false}
          style={[styles.face, isDigit ? styles.faceDigit : styles.faceGhost]}
        >
          <Text style={isDigit ? styles.digitLabel : styles.ghostLabel}>
            {label}
          </Text>
        </View>
      </AppPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  top: {
    paddingTop: space[12],
  },
  label: {
    ...textStyles.titleAboveSubtext,
    textAlign: 'center',
    color: colors.textMuted,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: space[24],
    marginBottom: space[12],
  },
  dot: {
    width: 16,
    height: 16,
    marginHorizontal: 10,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.fieldBorder,
    backgroundColor: 'transparent',
  },
  digitSlot: {
    width: 28,
    height: 36,
    marginHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: colors.fieldBorder,
  },
  digitSlotText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    lineHeight: 28,
  },
  hint: {
    minHeight: 20,
    textAlign: 'center',
    ...textStyles.subtext,
  },
  hintDanger: {
    color: colors.btnDangerLabel,
  },
  middle: {
    flex: 1,
    justifyContent: 'center',
    /** L/R inset comes from Screen / lock shell (`layout.screenHorizontalPadding`). */
  },
  pad: {
    width: '100%',
    alignSelf: 'stretch',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    width: '100%',
  },
  rowGap: {
    marginBottom: space[20],
  },
  cell: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: space[4],
  },
  hit: {
    height: KEY_H,
  },
  hitPressed: {
    opacity: 0.7,
  },
  face: {
    height: KEY_H,
    width: '100%',
    borderRadius: radii.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  faceDigit: {
    backgroundColor: colors.surface,
    borderColor: colors.fieldBorder,
  },
  faceGhost: {
    backgroundColor: 'transparent',
    borderColor: colors.strokeStrong,
  },
  digitLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
  },
  ghostLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  forgotLink: {
    marginTop: space[20],
    alignItems: 'center',
    paddingVertical: space[8],
  },
  forgotLinkText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.primaryInk,
  },
  forgotSpacer: {
    height: space[36],
  },
});
