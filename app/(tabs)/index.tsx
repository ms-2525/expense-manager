import { StyleSheet, Text, View } from 'react-native';

import { useDataMode } from '@/storage/mode/DataModeContext';
import { Screen } from '@/ui/components/Screen';
import { colors, fonts, radii } from '@/ui/theme/tokens';

/** Home placeholder — ledger and stats arrive in later tickets. */
export default function HomeScreen() {
  const { mode } = useDataMode();

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <View style={styles.content}>
        <Text style={styles.title}>Home</Text>
        <Text style={styles.subtitle}>
          Accounts, period stats, and recent activity will land here.
        </Text>
        <View style={styles.card}>
          <Text style={styles.cardLabel}>Data mode</Text>
          <Text style={styles.cardValue}>
            {mode ? mode.charAt(0).toUpperCase() + mode.slice(1) : '—'}
          </Text>
          <Text style={styles.cardHint}>
            Mode is fixed after setup. Online account wiring is ticket 11.
          </Text>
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
    fontSize: 18,
    color: colors.textPrimary,
  },
  cardHint: {
    marginTop: 8,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
});
