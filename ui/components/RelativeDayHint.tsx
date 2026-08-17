/**
 * Field-label bracket content: days from today (DateField / account as-of / txn hero).
 * FieldLabel wraps this in `(…)`. Last-txn titles use {@link LastTxnMetricTitle}.
 * Color matches running-balance captions.
 * Copy is SSOT via {@link formatRelativeDayFromTodayLabel} / relativeDayFromToday.
 */

import { StyleSheet, Text } from 'react-native';

import { relativeDayFromToday, relativeDayUnitWord } from '@/domain/dates';
import { colors, fonts, fontSize } from '@/ui/theme/tokens';

export function RelativeDayHint({ iso }: { iso: string }) {
  const relative = relativeDayFromToday(iso);

  if (relative.type === 'today') {
    return <Text style={styles.text}>today</Text>;
  }

  const unit = relativeDayUnitWord(relative.days);

  if (relative.type === 'past') {
    return (
      <Text style={styles.text}>
        <Text style={styles.count}>{relative.days}</Text>
        {` ${unit} ago`}
      </Text>
    );
  }

  return (
    <Text style={styles.text}>
      {'in '}
      <Text style={styles.count}>{relative.days}</Text>
      {` ${unit}`}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.accentPurple,
  },
  count: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.accentPurple,
  },
});
