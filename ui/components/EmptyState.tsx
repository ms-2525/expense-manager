import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { BUTTON_HEIGHT, Button } from '@/ui/components/Button';
import { MotionView } from '@/ui/motion';
import { colors, fonts, fontSize, iconSize, radii, space } from '@/ui/theme/tokens';

type EmptyStateProps = {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({
  icon = 'wallet-outline',
  title,
  body,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <View style={styles.root}>
      <MotionView>
        <View style={styles.card}>
          <View style={styles.iconWell}>
            <Ionicons name={icon} size={iconSize.empty} color={colors.primaryBright} />
          </View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.body}>{body}</Text>
          {actionLabel && onAction ? (
            // Spacing lives on this wrapper — margin on Button's Pressable style
            // is easy to lose in style-array merges / parent stretch.
            <View style={styles.ctaWrap}>
              <Button
                label={actionLabel}
                onPress={onAction}
                style={styles.cta}
              />
            </View>
          ) : null}
        </View>
      </MotionView>
    </View>
  );
}

const styles = StyleSheet.create({
  /** Fill the screen column so the CTA is not a shrink-wrapped left-aligned pill. */
  root: {
    alignSelf: 'stretch',
    width: '100%',
  },
  card: {
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    padding: space[24],
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  iconWell: {
    width: space[52],
    height: space[52],
    borderRadius: radii.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space[16],
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  body: {
    marginTop: space[8],
    marginBottom: 0,
    fontFamily: fonts.regular,
    fontSize: fontSize.body,
    lineHeight: space[22],
    color: colors.textMuted,
    textAlign: 'center',
  },
  /** Gap between body text and Add account — clear, independent of Button. */
  ctaWrap: {
    marginTop: space[40],
    alignSelf: 'stretch',
    width: '100%',
  },
  cta: {
    width: '100%',
    height: BUTTON_HEIGHT,
  },
});
