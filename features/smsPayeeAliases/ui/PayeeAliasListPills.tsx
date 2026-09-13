/**
 * Settings payee row: aliases as read-only pills, dot-separated, wrapping.
 */

import { StyleSheet, Text, View } from 'react-native';

import { SmsStaticChip } from '@/ui/sms/SmsKeywordChips';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

export function PayeeAliasListPills({
  aliases,
}: {
  aliases: readonly string[];
}) {
  if (aliases.length === 0) return null;
  return (
    <View style={styles.wrap}>
      {aliases.map((alias, index) => (
        <View key={`${index}-${alias}`} style={styles.item}>
          {index > 0 ? <Text style={styles.dot}>·</Text> : null}
          <SmsStaticChip label={alias} variant="neutral" />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginTop: space[6],
    gap: space[6],
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '100%',
  },
  dot: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginRight: space[6],
  },
});
