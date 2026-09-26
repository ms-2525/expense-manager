/**
 * Tappable cashback % chips under the Cashback % field (SMS payee pill family).
 */

import { StyleSheet, View } from 'react-native';

import type { CashbackSuggestPill } from '@/domain/transactions';
import { formatPercentLabel } from '@/domain/money';
import { FilterChip } from '@/ui/components/FilterChipStrip';
import { space } from '@/ui/theme/tokens';

export function CashbackSuggestPills({
  pills,
  onPick,
}: {
  pills: readonly CashbackSuggestPill[];
  onPick: (percentBp: number) => void;
}) {
  if (pills.length === 0) return null;
  return (
    <View style={styles.wrap}>
      {pills.map((pill) => {
        const rate = formatPercentLabel(pill.percentBp);
        const usage = `(~${pill.usageSharePct}%)`;
        return (
          <FilterChip
            key={String(pill.percentBp)}
            chip={{
              key: String(pill.percentBp),
              label: rate,
              labelMuted: usage,
              accessibilityLabel: `Use cashback ${rate} ${usage}`,
            }}
            selected={false}
            onPress={() => onPick(pill.percentBp)}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space[6],
    // Group adds gap space[12] (12px) above this row. Pull up by space[3]
    // so the field → pills gap is 9px = 50% of the original 18px.
    marginTop: -space[3],
  },
});
