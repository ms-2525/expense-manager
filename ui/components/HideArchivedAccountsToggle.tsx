import { StyleSheet, Text, View } from 'react-native';

import { Toggle } from '@/ui/components/Toggle';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

type Props = {
  value: boolean;
  onValueChange: (hideArchivedAccounts: boolean) => void;
};

/** Search Filters — labeled Hide archived switch. Default off = include history.
 * Analysis uses HideArchivedAccountsHeaderButton (header ring). */
export function HideArchivedAccountsToggle({ value, onValueChange }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        <Text style={styles.title}>Hide archived accounts</Text>
        <Text style={styles.hint}>History includes them unless this is on</Text>
      </View>
      <Toggle value={value} onValueChange={onValueChange} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    marginTop: space[12],
    marginBottom: space[8],
  },
  copy: { flex: 1 },
  title: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  hint: {
    marginTop: 2,
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
});
