/**
 * Analysis tab shell — placeholder until the Analysis hub screens are built.
 * Tab bar + route are wired; replace this body with Overview + report gallery.
 */
import { Text, StyleSheet, View } from 'react-native';

import { AppHeader } from '@/ui/components/AppHeader';
import { useTabBarScrollPadding } from '@/ui/components/FloatingTabBar';
import { Screen } from '@/ui/components/Screen';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

export default function AnalysisTabScreen() {
  const tabBarScrollPad = useTabBarScrollPadding();

  return (
    <Screen edges={['top', 'left', 'right']}>
      <AppHeader title="Analysis" />
      <View style={[styles.body, { paddingBottom: tabBarScrollPad }]}>
        <Text style={styles.title}>Analysis</Text>
        <Text style={styles.hint}>
          Hub coming next — Overview, category matrix, and reports will land
          here without rewriting the rest of the app.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    paddingHorizontal: space[16],
    paddingTop: space[12],
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
  },
  hint: {
    marginTop: space[8],
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    lineHeight: 20,
  },
});
