import { StyleSheet, Text, View } from 'react-native';

import { useDataMode } from '@/storage/mode/DataModeContext';
import { Screen } from '@/ui/components/Screen';
import { colors, fonts, radii } from '@/ui/theme/tokens';

/** Settings placeholder — currency, FY, PIN arrive in later tickets. */
export default function SettingsScreen() {
  const { mode, userId } = useDataMode();

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <View style={styles.content}>
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.subtitle}>
          Currency, financial year, and security options will live here.
        </Text>
        <View style={styles.card}>
          <Text style={styles.cardLabel}>Storage</Text>
          <Text style={styles.cardValue}>
            {mode === 'online' ? 'Online (cloud later)' : 'Offline (this device)'}
          </Text>
          {userId ? (
            <Text style={styles.cardHint}>Local profile ready</Text>
          ) : null}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingTop: 8,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 24,
    color: colors.textPrimary,
  },
  subtitle: {
    marginTop: 8,
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textMuted,
  },
  card: {
    marginTop: 24,
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    padding: 16,
  },
  cardLabel: {
    fontFamily: fonts.medium,
    fontSize: 12,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.textSecondary,
  },
  cardValue: {
    marginTop: 6,
    fontFamily: fonts.semibold,
    fontSize: 16,
    color: colors.textPrimary,
  },
  cardHint: {
    marginTop: 8,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.textMuted,
  },
});
