/**
 * Field-label bracket content: days from today (DateField / account as-of / txn hero).
 * FieldLabel wraps this in `(…)`. Color matches running-balance captions.
 * Copy is SSOT via {@link formatRelativeDayFromTodayLabel} / relativeDayFromToday.
 */

import { StyleSheet, Text } from 'react-native';

import { relativeDayFromToday } from '@/domain/dates';
import { colors, fonts, fontSize } from '@/ui/theme/tokens';

export function RelativeDayHint({ iso }: { iso: string }) {
  const relative = relativeDayFromToday(iso);

  if (relative.type === 'today') {
    return <Text style={styles.text}>today</Text>;
  }

  if (relative.type === 'past') {
    const unit = relative.days === 1 ? 'day' : 'days';
    return (
      <Text style={styles.text}>
        <Text style={styles.count}>{relative.days}</Text>
        {` ${unit} ago`}
      </Text>
    );
  }

  const unit = relative.days === 1 ? 'Day' : 'Days';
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
