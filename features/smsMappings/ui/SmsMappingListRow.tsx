/**
 * Live mapping row — match text, then Category / Subcategory / Payee lines.
 * Blank fields read as an em dash; there is no Live pill (everything here
 * is live).
 */

import { StyleSheet, Text, View } from 'react-native';

import type { SmsMapping } from '../domain';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

type Props = {
  mapping: SmsMapping;
  categoryName: string;
  subcategoryName: string;
  payeeName: string;
};

function FieldLine({ label, value }: { label: string; value: string }) {
  return (
    <Text style={styles.fieldLine} numberOfLines={2}>
      <Text style={styles.fieldLabel}>{label}: </Text>
      {value || '—'}
    </Text>
  );
}

export function SmsMappingListRow({
  mapping,
  categoryName,
  subcategoryName,
  payeeName,
}: Props) {
  return (
    <View style={styles.row}>
      <Text style={styles.match} numberOfLines={3}>
        {mapping.match}
      </Text>
      <FieldLine label="Category" value={categoryName} />
      <FieldLine label="Subcategory" value={subcategoryName} />
      <FieldLine label="Payee" value={payeeName} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: space[4],
  },
  match: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
    color: colors.textPrimary,
  },
  fieldLine: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  fieldLabel: {
    fontFamily: fonts.semibold,
    color: colors.textMuted,
  },
});
