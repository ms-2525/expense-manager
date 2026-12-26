/**
 * Shared commit-fail body (restore + Excel import).
 * Caller paints the canvas: Screen `canvasTint` + `useOutcomeHeaderWash`.
 */

import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/ui/components/Button';
import { outcomeTitleColor } from '@/ui/presentation/outcomePaint';
import {
  colors,
  fonts,
  fontSize,
  moneyFlow,
  radii,
  space,
} from '@/ui/theme/tokens';

export function OutcomeFailedStep({
  title,
  message,
  detail,
  onTryAgain,
}: {
  title: string;
  message: string;
  detail?: string | null;
  onTryAgain: () => void;
}) {
  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.pad}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
        <Text style={[styles.title, { color: outcomeTitleColor('failed') }]}>
          {title}
        </Text>
        <Text style={styles.sub}>{message}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </ScrollView>
      <View style={styles.footer}>
        <Button label="Try again" variant="primary" onPress={onTryAgain} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  pad: {
    paddingTop: space[8],
    paddingBottom: space[24],
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    marginBottom: space[4],
  },
  sub: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginBottom: space[16],
    lineHeight: 20,
  },
  detail: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    lineHeight: 20,
    padding: space[12],
    borderRadius: radii.sm,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: moneyFlow.expense.border,
  },
  footer: {
    paddingTop: space[8],
    paddingBottom: space[8],
    gap: space[8],
  },
});
