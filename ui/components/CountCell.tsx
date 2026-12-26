/**
 * Compact count well — number on top, small label below.
 * `CountCell` + `CountGrid` = separate wells (Create backup / Restore).
 * `CountSplitCard` = one well with vertical dividers (All attachments).
 * Do not use FieldLabel here (that is form chrome).
 */

import { Fragment, type ReactNode } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import {
  formatGroupedCount,
  type AmountDisplayFormat,
} from '@/domain/money';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

export type CountCellTone = 'exp' | 'inc' | 'inv' | 'xfer' | 'ok' | 'warn';

export type CountSplitItem = {
  n: string | number;
  label: string;
  tone?: CountCellTone;
};

export function CountGrid({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.grid, style]}>{children}</View>;
}

function CountMetric({
  n,
  label,
  tone,
  amountDisplayFormat,
}: {
  n: string | number;
  label: string;
  tone?: CountCellTone;
  amountDisplayFormat: AmountDisplayFormat;
}) {
  const text =
    typeof n === 'number' ? formatGroupedCount(n, amountDisplayFormat) : n;
  return (
    <View style={styles.metric}>
      <Text
        style={[
          styles.n,
          tone === 'exp' && styles.nExp,
          tone === 'inc' && styles.nInc,
          tone === 'inv' && styles.nInv,
          tone === 'xfer' && styles.nXfer,
          tone === 'ok' && styles.nOk,
          tone === 'warn' && styles.nWarn,
        ]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        {text}
      </Text>
      <Text style={styles.label} numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

export function CountCell({
  n,
  label,
  tone,
  amountDisplayFormat,
}: {
  n: string | number;
  label: string;
  tone?: CountCellTone;
  amountDisplayFormat: AmountDisplayFormat;
}) {
  return (
    <CountWell>
      <CountMetric
        n={n}
        label={label}
        tone={tone}
        amountDisplayFormat={amountDisplayFormat}
      />
    </CountWell>
  );
}

export function CountSplitCard({
  items,
  selected = false,
  tone,
  amountDisplayFormat,
  onPress,
  accessibilityLabel,
  style,
}: {
  items: readonly CountSplitItem[];
  selected?: boolean;
  tone?: CountCellTone;
  amountDisplayFormat: AmountDisplayFormat;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <CountWell
      selected={selected}
      tone={tone}
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      style={[styles.splitCard, style]}
    >
      <View style={styles.splitRow}>
        {items.map((item, index) => (
          <Fragment key={item.label}>
            {index > 0 ? <View style={styles.splitDivider} /> : null}
            <CountMetric
              n={item.n}
              label={item.label}
              tone={item.tone}
              amountDisplayFormat={amountDisplayFormat}
            />
          </Fragment>
        ))}
      </View>
    </CountWell>
  );
}

function CountWell({
  children,
  selected = false,
  tone,
  onPress,
  accessibilityLabel,
  style,
}: {
  children: ReactNode;
  selected?: boolean;
  tone?: CountCellTone;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const wellStyle = [
    styles.cell,
    selected && tone == null && styles.cellOn,
    selected && tone === 'ok' && styles.cellOkOn,
    selected && tone === 'warn' && styles.cellWarnOn,
    style,
  ];

  if (onPress) {
    return (
      <AppPressable
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={wellStyle}
      >
        {children}
      </AppPressable>
    );
  }

  return <View style={wellStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    gap: space[8],
  },
  cell: {
    flex: 1,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.stroke,
    paddingVertical: space[12],
    alignItems: 'center',
    backgroundColor: colors.whiteA05,
  },
  splitCard: {
    flexGrow: 0,
    alignSelf: 'stretch',
  },
  metric: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    alignSelf: 'stretch',
  },
  splitDivider: {
    width: 1,
    marginVertical: space[4],
    backgroundColor: colors.whiteA14,
  },
  n: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    alignSelf: 'stretch',
    textAlign: 'center',
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginTop: 4,
    textAlign: 'center',
  },
  nExp: { color: colors.moneyNegative },
  nInc: { color: colors.moneyPositive },
  nInv: { color: colors.accentOrange },
  nXfer: { color: colors.primaryInk },
  nOk: { color: colors.moneyPositive },
  nWarn: { color: colors.btnWarningLabel },
  cellOn: {
    borderColor: colors.strokeStrong,
    backgroundColor: colors.whiteA05,
  },
  cellOkOn: {
    borderColor: colors.btnSuccessBorder,
    backgroundColor: colors.successSoft,
  },
  cellWarnOn: {
    borderColor: colors.btnWarningBorder,
    backgroundColor: colors.btnWarningBg,
  },
});
