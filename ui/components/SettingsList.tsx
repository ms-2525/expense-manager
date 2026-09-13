/**
 * Shared Settings list chrome — groups + rows used by Settings root and hubs
 * (e.g. Backup & Restore). Keep look identical: Payment modes style everywhere.
 */

import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import type { MasterScope } from '@/domain/masters';
import { masterScopeUiLabel } from '@/ui/presentation';
import { AppPressable } from '@/ui/components/AppPressable';
import { GradientSurface } from '@/ui/components/GradientSurface';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  radii,
  space,
  textStyles,
  type SettingsSectionAccent,
} from '@/ui/theme/tokens';

export function SettingsGroup({
  label,
  accent,
  children,
}: {
  label?: string;
  accent: SettingsSectionAccent;
  children: ReactNode;
}) {
  return (
    <>
      {label ? (
        <Text style={[styles.groupLabel, { color: accent.solid }]}>{label}</Text>
      ) : null}
      <GradientSurface
        variant="surface"
        style={[styles.group, { borderColor: accent.border }]}
      >
        <View
          pointerEvents="none"
          style={[styles.groupAccentWash, { backgroundColor: accent.soft }]}
        />
        {children}
      </GradientSurface>
    </>
  );
}

/**
 * Settings list row — identical chrome for every section (Data / Display / …).
 *
 *   [icon]  Title                    value [›]
 *           detail text         detailValue
 *
 * Optional `scope` renders a Global / Account-wise pill right after the title.
 */
export function SettingsRow({
  accent,
  icon,
  iconText,
  title,
  value,
  detail,
  detailValue,
  scope,
  muted,
  valueColor,
  onPress,
}: {
  accent: SettingsSectionAccent;
  /** Ionicons glyph — omit when using `iconText`. */
  icon?: keyof typeof Ionicons.glyphMap;
  /** Literal mark in the icon well (e.g. `%` for cashback). */
  iconText?: string;
  title: string;
  value: string;
  detail: string;
  /** Optional trailing value on the same line as detail (e.g. time format). */
  detailValue?: string;
  /** When set, shows a Global / Account-wise indicator pill after the title. */
  scope?: MasterScope;
  muted?: boolean;
  /** Override trailing value color (e.g. alert "!"). */
  valueColor?: string;
  onPress?: () => void;
}) {
  const iconColor = muted ? colors.textMuted : accent.solid;
  const navigable = typeof onPress === 'function';
  const isAccountWise = scope === 'account_wise';
  const scopeLabel = scope != null ? masterScopeUiLabel(scope) : null;
  const a11yValue = [value, detailValue, scopeLabel].filter(Boolean).join(', ');

  const content = (
    <View style={[styles.row, muted && styles.rowMuted]}>
      <View
        style={[
          styles.iconWell,
          {
            backgroundColor: muted ? colors.surfaceHighlight : accent.soft,
            borderColor: muted ? colors.strokeStrong : accent.border,
          },
        ]}
      >
        {iconText ? (
          <Text style={[styles.iconText, { color: iconColor }]}>{iconText}</Text>
        ) : icon ? (
          <Ionicons name={icon} size={iconSize.chevron} color={iconColor} />
        ) : null}
      </View>
      <View style={styles.rowBody}>
        <View style={styles.rowTop}>
          <View style={styles.rowTitleCluster}>
            <Text
              style={[styles.rowTitle, muted && styles.rowTitleMuted]}
              numberOfLines={1}
            >
              {title}
            </Text>
            {scopeLabel ? (
              <View
                style={[
                  styles.scopePill,
                  isAccountWise
                    ? styles.scopePillAccountWise
                    : styles.scopePillGlobal,
                ]}
              >
                <Text
                  style={[
                    styles.scopePillText,
                    isAccountWise
                      ? styles.scopePillTextAccountWise
                      : styles.scopePillTextGlobal,
                  ]}
                  numberOfLines={1}
                >
                  {scopeLabel}
                </Text>
              </View>
            ) : null}
          </View>
          {value ? (
            <Text
              style={[
                styles.rowValue,
                muted && styles.rowValueMuted,
                valueColor ? { color: valueColor } : null,
              ]}
              numberOfLines={1}
            >
              {value}
            </Text>
          ) : null}
          {navigable ? (
            <Ionicons
              name="chevron-forward"
              size={iconSize.chevron}
              color={colors.textMuted}
              style={styles.rowChevron}
            />
          ) : null}
        </View>
        <View style={styles.rowDetailRow}>
          <Text style={styles.rowDetail}>{detail}</Text>
          {detailValue ? (
            <Text
              style={[styles.rowDetailValue, muted && styles.rowValueMuted]}
              numberOfLines={1}
            >
              {detailValue}
            </Text>
          ) : null}
          {navigable ? <View style={styles.rowChevronSpacer} /> : null}
        </View>
      </View>
    </View>
  );

  if (navigable) {
    return (
      <AppPressable
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${a11yValue}`}
        onPress={onPress}
        style={({ pressed }) => pressed && styles.rowPressed}
      >
        {content}
      </AppPressable>
    );
  }

  return content;
}

export function SettingsDivider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.divider, style]} />;
}

const styles = StyleSheet.create({
  groupLabel: {
    // No marginTop — AppHeader already owns the gap under the title band so the
    // first group lines up with Home / Transactions content. Spacing between
    // groups comes from `group.marginBottom` only.
    marginBottom: space[8],
    marginLeft: space[4],
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  group: {
    marginBottom: space[20],
    position: 'relative',
  },
  groupAccentWash: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[12],
    paddingVertical: space[14],
    paddingHorizontal: space[14],
  },
  rowMuted: {
    opacity: 0.72,
  },
  rowPressed: {
    opacity: 0.9,
  },
  iconWell: {
    width: space[36],
    height: space[36],
    borderRadius: radii.sm,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: space[2],
  },
  iconText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    lineHeight: 22,
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minHeight: space[20],
  },
  rowTitleCluster: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
  },
  rowTitle: {
    ...textStyles.titleAboveSubtext,
    flexShrink: 1,
    minWidth: 0,
    lineHeight: 20,
  },
  rowTitleMuted: {
    color: colors.textSoft,
  },
  rowValue: {
    flexShrink: 0,
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
    lineHeight: 20,
    color: colors.textSoft,
    textAlign: 'right',
  },
  rowValueMuted: {
    color: colors.textMuted,
  },
  scopePill: {
    flexShrink: 0,
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: space[8],
    paddingVertical: 2,
  },
  scopePillGlobal: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryGlow,
  },
  scopePillAccountWise: {
    backgroundColor: colors.accentOrangeSoft,
    borderColor: colors.orangeA40,
  },
  scopePillText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    lineHeight: 14,
  },
  scopePillTextGlobal: {
    color: colors.primaryInk,
  },
  scopePillTextAccountWise: {
    color: colors.accentOrange,
  },
  rowChevron: {
    flexShrink: 0,
    marginLeft: -space[2],
  },
  rowChevronSpacer: {
    width: 16,
    flexShrink: 0,
    marginLeft: -space[2],
  },
  rowDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    marginTop: space[4],
    minHeight: 18,
  },
  rowDetail: {
    ...textStyles.subtext,
    flex: 1,
    minWidth: 0,
    lineHeight: 18,
  },
  rowDetailValue: {
    flexShrink: 1,
    maxWidth: '42%',
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
    lineHeight: 18,
    color: colors.textSoft,
    textAlign: 'right',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.strokeStrong,
    alignSelf: 'stretch',
  },
});
