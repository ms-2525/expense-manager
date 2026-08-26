import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { GradientSurface } from '@/ui/components/GradientSurface';
import {
  hubActionCardPalette,
  type HubActionCardTone,
} from '@/ui/components/hubActionCardTone';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  radii,
  space,
} from '@/ui/theme/tokens';

export type { HubActionCardTone };

export function HubActionCard({
  accessibilityLabel,
  icon,
  title,
  detail,
  meta,
  tone,
  onPress,
}: {
  accessibilityLabel: string;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  detail: string;
  meta: string;
  tone: HubActionCardTone;
  onPress: () => void;
}) {
  const palette = hubActionCardPalette(tone);

  return (
    <View style={styles.cardSlot}>
      <AppPressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [pressed && styles.cardPressed]}
      >
        <GradientSurface
          variant="custom"
          borderRadius={radii.card}
          borderWidth={1.5}
          style={[styles.card, { borderColor: palette.border }]}
        >
          <View
            style={[
              styles.iconWell,
              {
                backgroundColor: palette.wellBg,
                borderColor: palette.wellBorder,
              },
            ]}
          >
            <Ionicons name={icon} size={iconSize.empty} color={palette.iconColor} />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardTitle}>{title}</Text>
            <Text style={styles.cardDetail}>{detail}</Text>
            <Text style={[styles.cardMeta, { color: palette.iconColor }]}>
              {meta}
            </Text>
          </View>
          <View
            style={[
              styles.chevronWell,
              {
                backgroundColor: palette.wellBg,
                borderColor: palette.chevronBorder,
              },
            ]}
          >
            <Ionicons
              name="chevron-forward"
              size={iconSize.chevron}
              color={palette.iconColor}
            />
          </View>
        </GradientSurface>
      </AppPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  cardSlot: {
    alignSelf: 'stretch',
  },
  cardPressed: {
    opacity: 0.88,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[14],
    paddingVertical: space[16],
    paddingHorizontal: space[16],
    minHeight: 112,
  },
  iconWell: {
    width: 56,
    height: 56,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    borderWidth: 1.5,
  },
  cardBody: {
    flex: 1,
    minWidth: 0,
  },
  cardTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    lineHeight: 22,
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  cardDetail: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginTop: space[4],
    lineHeight: 18,
  },
  cardMeta: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    marginTop: space[8],
    lineHeight: 16,
  },
  chevronWell: {
    width: 32,
    height: 32,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    borderWidth: 1,
  },
});
