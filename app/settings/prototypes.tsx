/**
 * Thin Settings hub → transaction-screen prototypes.
 * Delete with prototype/transaction-screens/ (see that folder’s README).
 */

import { useRouter, type Href } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  PROTOTYPE_OPTIONS,
} from '@/prototype/transaction-screens';
import { AppPressable } from '@/ui/components/AppPressable';
import { Screen } from '@/ui/components/Screen';
import {
  colors,
  fonts,
  fontSize,
  layout,
  radii,
  space,
  textStyles,
} from '@/ui/theme/tokens';

export default function PrototypesHubScreen() {
  const router = useRouter();

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.lead}>
          Throwaway layouts for Add / Edit / Detail transaction. Production
          forms are unchanged. Open an option, then switch Detail · Edit · Add
          on the preview.
        </Text>
        <Text style={styles.leadMuted}>
          B–E each try a research-backed bottom action bar (dual / stack /
          trailing / thirds). A keeps the live production footer as baseline.
          Open Edit mode to compare footers. Delete folder{' '}
          <Text style={styles.mono}>prototype/transaction-screens</Text> when
          done (see its README).
        </Text>

        {PROTOTYPE_OPTIONS.map((opt) => (
          <AppPressable
            key={opt.id}
            accessibilityRole="button"
            onPress={() =>
              router.push(
                `/settings/prototype-preview?option=${opt.id}` as Href,
              )
            }
            style={({ pressed }) => [
              styles.card,
              pressed && styles.cardPressed,
            ]}
          >
            <View style={styles.letterWell}>
              <Text style={styles.letter}>{opt.letter}</Text>
            </View>
            <View style={styles.cardBody}>
              <Text style={styles.title}>{opt.title}</Text>
              <Text style={styles.summary}>{opt.summary}</Text>
              <Text style={styles.bestFor}>Best for: {opt.bestFor}</Text>
            </View>
          </AppPressable>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[12],
    paddingBottom: space[40],
    gap: space[10],
  },
  lead: {
    fontFamily: fonts.medium,
    fontSize: fontSize.body,
    color: colors.textSoft,
    lineHeight: 22,
    marginBottom: space[4],
  },
  leadMuted: {
    ...textStyles.subtext,
    lineHeight: 18,
    marginBottom: space[12],
  },
  mono: {
    fontFamily: fonts.semibold,
    color: colors.textPrimary,
  },
  card: {
    flexDirection: 'row',
    gap: space[12],
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    padding: space[14],
  },
  cardPressed: {
    opacity: 0.88,
  },
  letterWell: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize.xl,
    color: colors.primaryBright,
  },
  cardBody: {
    flex: 1,
    minWidth: 0,
    gap: space[4],
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
  },
  summary: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    lineHeight: 18,
  },
  bestFor: {
    fontFamily: fonts.medium,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
    marginTop: space[2],
  },
});
