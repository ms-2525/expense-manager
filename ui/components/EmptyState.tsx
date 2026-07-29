import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/ui/components/Button';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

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
    <View style={styles.card}>
      <View style={styles.iconWell}>
        <Ionicons name={icon} size={28} color={colors.primaryBright} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} style={styles.cta} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    padding: space[24],
    alignItems: 'center',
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
    fontFamily: fonts.regular,
    fontSize: fontSize.body,
    lineHeight: space[22],
    color: colors.textMuted,
    textAlign: 'center',
  },
  cta: {
    marginTop: space[20],
    alignSelf: 'stretch',
  },
});
