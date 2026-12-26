/**
 * Amount calculator screen (PRD §9.2c / §28.6).
 *
 * Math stays in domain/money. This file is only the keypad shell.
 *
 * Android: size and paint on an inner View (collapsable={false}), not on
 * Pressable — same pattern as Button / DateField.
 *
 * Modal always portals to app root ({@link OverlayPortal}); mount only while open.
 *
 * Layout: screen is sized from useWindowDimensions (not flex:1 alone) and the
 * keypad is absolute-bottom. Modal’s first flex pass often has incomplete
 * height; marginTop:'auto' then paints mid-screen for a frame and snaps.
 */

import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  useEffect,
  useMemo,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';
import {
  Keyboard,
  Modal,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  screenFadeMotion,
  screenSheetMotion,
  useOverlayMount,
  type OverlayMotionVariant,
} from '@/ui/motion';
import { OverlayPortal } from '@/ui/overlay/OverlayHost';

import {
  allowsDecimals,
  formatAmountTypingDisplay,
  formatMinorAmount,
  minorToAmountInput,
  parseAmountToMinor,
  roundDisplayToMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  calculatorBackspace,
  calculatorClear,
  calculatorDecimal,
  calculatorDigit,
  calculatorEquals,
  calculatorOp,
  calculatorToggleSign,
  canCommitCalculator,
  createCalculatorState,
  liveCalculatorResult,
  type CalculatorState,
} from '@/ui/calculator/amountCalculatorState';
import { colors, fonts, fontSize, iconSize, radii, space } from '@/ui/theme/tokens';

export type AmountCalculatorProps = {
  visible: boolean;
  seedValue: string;
  amountDisplayFormat: AmountDisplayFormat;
  currencySymbol?: string;
  onConfirm: (displayValue: string) => void;
  onDiscard: () => void;
  /** Overlay enter/exit — default sheet (slide up). */
  motionVariant?: OverlayMotionVariant;
};

const KEY_H = 60;
/** Digit / op glyph size inside keys. */
const KEY_GLYPH = 28;

type Face = 'default' | 'op' | 'util' | 'confirm' | 'discard';

type IonIconName = ComponentProps<typeof Ionicons>['name'];
type MciIconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

function seedState(
  seedValue: string,
  format: AmountDisplayFormat,
): CalculatorState {
  const trimmed = seedValue.trim();
  if (!trimmed) return createCalculatorState('');
  try {
    const minor = parseAmountToMinor(trimmed, format);
    // Entry buffer stays plain digits; display applies grouping from settings.
    const plain = minorToAmountInput(minor, format).replace(/,/g, '');
    return createCalculatorState(plain);
  } catch {
    return createCalculatorState(trimmed.replace(/,/g, ''));
  }
}

/** Group plain entry (or keep as-is for integer / no-separator format). */
function displayPlainEntry(
  plain: string,
  format: AmountDisplayFormat,
): string {
  return formatAmountTypingDisplay(plain, format);
}

/** Round + group a live calculator number for expression / result chrome. */
function displayCalcNumber(
  n: number,
  format: AmountDisplayFormat,
): string {
  try {
    const minor = roundDisplayToMinor(n, format);
    return formatMinorAmount(minor, format);
  } catch {
    return String(n);
  }
}

/**
 * One key: flex cell (View) + Pressable hit + painted face (View).
 * Flex / chrome never live on Pressable (Android).
 * Math glyphs use MaterialCommunityIcons (÷ / ± render poorly as text).
 */
function Key({
  label,
  icon,
  mci,
  accessibilityLabel,
  onPress,
  face = 'default',
  flex = 1,
  disabled = false,
  glyphSize = KEY_GLYPH,
}: {
  label?: string;
  icon?: IonIconName;
  mci?: MciIconName;
  accessibilityLabel: string;
  onPress: () => void;
  face?: Face;
  flex?: number;
  disabled?: boolean;
  glyphSize?: number;
}) {
  const iconColor =
    face === 'confirm'
      ? colors.btnSuccessLabel
      : face === 'discard'
        ? colors.btnDangerLabel
        : face === 'op'
          ? colors.primaryInk
          : colors.textPrimary;

  return (
    <View style={[styles.cell, { flex }]}>
      <AppPressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.hit,
          (pressed || disabled) && styles.hitDim,
        ]}
      >
        <View
          collapsable={false}
          style={[
            styles.face,
            face === 'op' && styles.faceOp,
            face === 'util' && styles.faceUtil,
            face === 'confirm' && styles.faceConfirm,
            face === 'discard' && styles.faceDiscard,
          ]}
        >
          {mci != null ? (
            <MaterialCommunityIcons
              name={mci}
              size={iconSize.calculatorKey}
              color={iconColor}
            />
          ) : icon != null ? (
            <Ionicons name={icon} size={iconSize.calculatorKey} color={iconColor} />
          ) : (
            <Text
              style={[
                styles.faceLabel,
                { fontSize: glyphSize },
                face === 'op' && styles.faceLabelOp,
                face === 'confirm' && styles.faceLabelConfirm,
                face === 'discard' && styles.faceLabelDiscard,
              ]}
            >
              {label}
            </Text>
          )}
        </View>
      </AppPressable>
    </View>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

export function AmountCalculator({
  visible,
  seedValue,
  amountDisplayFormat,
  currencySymbol = '₹',
  onConfirm,
  onDiscard,
  motionVariant = 'sheet',
}: AmountCalculatorProps) {
  const insets = useSafeAreaInsets();
  /**
   * Modal’s first flex pass often has incomplete height, so `marginTop: 'auto'`
   * (or flex-end) paints the pad in the wrong place for a frame, then snaps.
   * Window metrics are known immediately — size the screen from those.
   */
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const { mounted, showContent } = useOverlayMount(visible);
  const sheetMotion =
    motionVariant === 'dialog' ? screenFadeMotion() : screenSheetMotion();
  const allowDecimal = allowsDecimals(amountDisplayFormat);
  const [state, setState] = useState<CalculatorState>(() =>
    seedState(seedValue, amountDisplayFormat),
  );

  useEffect(() => {
    if (visible) {
      Keyboard.dismiss();
      setState(seedState(seedValue, amountDisplayFormat));
    }
  }, [visible, seedValue, amountDisplayFormat]);

  const live = useMemo(() => liveCalculatorResult(state), [state]);
  const canConfirm = canCommitCalculator(state);

  /**
   * Big value: empty → "Enter an amount" (no zero + separate hint).
   * Entry buffer + live result both respect Settings amount format
   * (Indian / Western commas, or no-separator).
   */
  const resultText = useMemo(() => {
    if (state.error === 'div_zero') return 'Cannot divide by zero';
    if (state.error === 'invalid') return 'Invalid';

    const showEntryBuffer =
      state.pendingOp == null ||
      (!state.justEvaluated && state.entry !== '');

    if (showEntryBuffer && state.pendingOp == null) {
      if (!state.entry) return 'Enter an amount';
      return `${currencySymbol}${displayPlainEntry(state.entry, amountDisplayFormat)}`;
    }

    if (!live.ok) {
      if (live.reason === 'empty') return 'Enter an amount';
      return 'Invalid';
    }
    try {
      return `${currencySymbol}${displayCalcNumber(live.result, amountDisplayFormat)}`;
    } catch {
      return String(live.result);
    }
  }, [state, live, amountDisplayFormat, currencySymbol]);

  const resultIsPlaceholder = resultText === 'Enter an amount';

  const expressionLine = useMemo(() => {
    const parts: string[] = [];
    if (state.acc != null && state.pendingOp) {
      parts.push(displayCalcNumber(state.acc, amountDisplayFormat));
      parts.push(state.pendingOp);
    }
    if (state.entry && !state.justEvaluated) {
      parts.push(displayPlainEntry(state.entry, amountDisplayFormat));
    } else if (state.entry && state.justEvaluated && !state.pendingOp) {
      // Post-equals: expression can stay blank; big box has the result.
    }
    return parts.join(' ');
  }, [state, amountDisplayFormat]);

  function handleConfirm() {
    if (!canConfirm || !live.ok) return;
    try {
      const minor = roundDisplayToMinor(live.result, amountDisplayFormat);
      onConfirm(minorToAmountInput(minor, amountDisplayFormat));
    } catch {
      // leave open on range error
    }
  }

  if (!mounted) return null;

  const topPad = insets.top + space[12];
  // Absolute children ignore parent padding on RN — apply bottom inset on the pad.
  const padBottom = insets.bottom + space[12];

  return (
    <OverlayPortal>
    <Modal
      visible
      transparent
      animationType="none"
      onRequestClose={onDiscard}
      statusBarTranslucent
    >
      {/*
        RN Modal opens a separate native window — GH Pressable (keys)
        needs its own root inside Modal or taps feel dead.
      */}
      <GestureHandlerRootView style={styles.ghRoot}>
      {showContent ? (
      <Animated.View
        collapsable={false}
        entering={sheetMotion.entering}
        exiting={sheetMotion.exiting}
        style={[
          styles.screen,
          {
            width: windowWidth,
            height: windowHeight,
            paddingTop: topPad,
          },
        ]}
      >
        <Text style={styles.title} numberOfLines={2}>
          Value for the Amount Field
        </Text>

        {/*
          Pin keypad to the bottom of a known-height screen.
          Absolute bottom avoids flex/auto-margin first-frame jumps inside Modal.
        */}
        <View style={[styles.pad, { bottom: padBottom }]}>
          <View style={styles.display}>
            <Text style={styles.expression} numberOfLines={2}>
              {expressionLine || ' '}
            </Text>
            <Text
              style={[
                styles.result,
                resultIsPlaceholder && styles.resultPlaceholder,
                state.error === 'div_zero' && styles.resultError,
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.5}
            >
              {resultText}
            </Text>
          </View>

          <Row>
            <Key
              label="C"
              accessibilityLabel="Clear"
              face="util"
              onPress={() => setState(calculatorClear())}
            />
            <Key
              mci="plus-minus-variant"
              accessibilityLabel="Toggle sign"
              face="util"
              onPress={() => setState((s) => calculatorToggleSign(s))}
            />
            <Key
              icon="backspace-outline"
              accessibilityLabel="Backspace"
              face="util"
              onPress={() => setState((s) => calculatorBackspace(s))}
            />
            <Key
              mci="division"
              accessibilityLabel="Divide"
              face="op"
              onPress={() => setState((s) => calculatorOp(s, '÷'))}
            />
          </Row>
          <Row>
            {(['7', '8', '9'] as const).map((d) => (
              <Key
                key={d}
                label={d}
                accessibilityLabel={d}
                onPress={() =>
                  setState((s) => calculatorDigit(s, d, allowDecimal))
                }
              />
            ))}
            <Key
              mci="close"
              accessibilityLabel="Multiply"
              face="op"
              onPress={() => setState((s) => calculatorOp(s, '×'))}
            />
          </Row>
          <Row>
            {(['4', '5', '6'] as const).map((d) => (
              <Key
                key={d}
                label={d}
                accessibilityLabel={d}
                onPress={() =>
                  setState((s) => calculatorDigit(s, d, allowDecimal))
                }
              />
            ))}
            <Key
              mci="minus"
              accessibilityLabel="Subtract"
              face="op"
              onPress={() => setState((s) => calculatorOp(s, '-'))}
            />
          </Row>
          <Row>
            {(['1', '2', '3'] as const).map((d) => (
              <Key
                key={d}
                label={d}
                accessibilityLabel={d}
                onPress={() =>
                  setState((s) => calculatorDigit(s, d, allowDecimal))
                }
              />
            ))}
            <Key
              mci="plus"
              accessibilityLabel="Add"
              face="op"
              onPress={() => setState((s) => calculatorOp(s, '+'))}
            />
          </Row>
          <Row>
            <Key
              label="0"
              accessibilityLabel="0"
              onPress={() =>
                setState((s) => calculatorDigit(s, '0', allowDecimal))
              }
            />
            <Key
              label="."
              accessibilityLabel="Decimal"
              disabled={!allowDecimal}
              onPress={() => setState((s) => calculatorDecimal(s, true))}
            />
            {/* Equals is the wide key (not zero). */}
            <Key
              mci="equal"
              accessibilityLabel="Equals"
              face="op"
              flex={2}
              onPress={() => setState((s) => calculatorEquals(s))}
            />
          </Row>
          <Row>
            <Key
              icon="close"
              accessibilityLabel="Discard"
              face="discard"
              onPress={onDiscard}
            />
            <Key
              icon="checkmark"
              accessibilityLabel="Confirm"
              face="confirm"
              disabled={!canConfirm}
              onPress={handleConfirm}
            />
          </Row>
          {/* Always reserve the old bottom-hint band so the pad never jumps. */}
          <View style={styles.bottomPad} />
        </View>
      </Animated.View>
      ) : null}
      </GestureHandlerRootView>
    </Modal>
    </OverlayPortal>
  );
}

const styles = StyleSheet.create({
  ghRoot: {
    flex: 1,
  },
  screen: {
    backgroundColor: colors.background,
    paddingHorizontal: space[12],
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: fontSize['4xl'],
    color: colors.textMuted,
    textAlign: 'center',
    width: '100%',
  },

  /**
   * Keypad + amount display: pinned to the bottom of the (explicitly sized)
   * screen so Modal’s first flex pass cannot leave it mid-screen for a frame.
   * `bottom` is applied inline (safe-area + padding).
   */
  pad: {
    position: 'absolute',
    left: space[12],
    right: space[12],
  },
  display: {
    paddingHorizontal: space[8],
    paddingBottom: space[16],
    alignItems: 'flex-end',
  },
  expression: {
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.textSoft,
    minHeight: 22,
    textAlign: 'right',
    width: '100%',
  },
  result: {
    fontFamily: fonts.bold,
    fontSize: fontSize['5xl'],
    color: colors.textPrimary,
    textAlign: 'right',
    width: '100%',
    marginTop: space[4],
  },
  resultPlaceholder: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xl,
    color: colors.textMuted,
  },
  resultError: {
    color: colors.moneyNegative,
    fontSize: fontSize.xl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  cell: {
    minWidth: 0,
    padding: space[4],
  },
  hit: {
    height: KEY_H,
  },
  hitDim: {
    opacity: 0.7,
  },
  face: {
    height: KEY_H,
    width: '100%',
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  faceOp: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryA40,
  },
  faceUtil: {
    backgroundColor: colors.surfaceAlt,
  },
  faceConfirm: {
    backgroundColor: colors.btnSuccessBg,
    borderColor: colors.btnSuccessBorder,
  },
  faceDiscard: {
    backgroundColor: colors.btnDangerBg,
    borderColor: colors.btnDangerBorder,
  },
  faceLabel: {
    fontFamily: fonts.semibold,
    color: colors.textPrimary,
  },
  faceLabelOp: {
    color: colors.primaryInk,
  },
  faceLabelConfirm: {
    color: colors.btnSuccessLabel,
  },
  faceLabelDiscard: {
    color: colors.btnDangerLabel,
  },
  /** Blank stand-in for the former bottom hint line (stable keypad inset). */
  bottomPad: {
    height: fontSize.sm + space[4] + space[4],
    marginTop: space[4],
  },
});



